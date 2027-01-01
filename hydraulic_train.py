"""SafeTwin research lab: measured UCI hydraulic cycles, not factory safety validation."""
import argparse
import hashlib
import json
from pathlib import Path
import zipfile

import numpy as np
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, balanced_accuracy_score, f1_score, confusion_matrix, precision_recall_fscore_support, roc_auc_score

ARCHIVE_SHA256 = "24128aad2ee45eea7e6b63ebbd9992cdf25d0483a2cebefbfc13bc69079af1f2"
SENSORS = {"PS1": ("Pressure", "bar", 100), "EPS1": ("Motor power", "W", 100),
           "FS1": ("Flow 1", "L/min", 10), "FS2": ("Flow 2", "L/min", 10),
           "TS1": ("Temperature", "°C", 1), "VS1": ("Vibration", "mm/s", 1)}
STATS = ("mean", "std", "min", "max")
CLASSES = [0, 1, 2]
SEED = 42

def read_cycles(path):
    with open(path, "rb") as file:
        digest = hashlib.file_digest(file, "sha256").hexdigest()
    if digest != ARCHIVE_SHA256:
        raise ValueError("Archive SHA-256 differs from documented UCI release")
    features, traces = [], {}
    with zipfile.ZipFile(path) as archive:
        profile = np.loadtxt(archive.open("profile.txt"), dtype=int)
        if profile.shape != (2205, 5) or not np.isin(profile[:, 2], CLASSES).all():
            raise ValueError("Unexpected profile")
        for name, (_, _, hz) in SENSORS.items():
            a = np.loadtxt(archive.open(name + ".txt"))
            if a.shape != (len(profile), hz * 60) or not np.isfinite(a).all():
                raise ValueError(f"Invalid sensor {name}")
            features.extend([a.mean(axis=1), a.std(axis=1), a.min(axis=1), a.max(axis=1)])
            traces[name] = a.reshape(len(profile), 60, hz).mean(axis=2)
    return np.column_stack(features), profile, traces

def split_profiles(profile):
    # Hold out complete combinations of OTHER component settings, not individual neighboring cycles.
    groups = np.unique(profile[:, [0, 1, 3]], axis=0, return_inverse=True)[1]
    y = profile[:, 2]
    trainval, test = next(GroupShuffleSplit(n_splits=1, test_size=.2, random_state=42).split(profile, y, groups))
    a, b = next(GroupShuffleSplit(n_splits=1, test_size=.25, random_state=43).split(profile[trainval], y[trainval], groups[trainval]))
    train, val = trainval[a], trainval[b]
    sets = [set(groups[i]) for i in (train, val, test)]
    assert not any(sets[i] & sets[j] for i,j in [(0,1),(0,2),(1,2)])
    assert sum(map(len,(train,val,test))) == len(profile)
    assert all(set(y[i]) == set(CLASSES) for i in (train,val,test))
    return train, val, test, groups

def metrics(y, predicted):
    p,r,f,n = precision_recall_fscore_support(y,predicted,labels=CLASSES,zero_division=0)
    return dict(accuracy=float(accuracy_score(y,predicted)),
                balanced_accuracy=float(balanced_accuracy_score(y,predicted)),
                macro_f1=float(f1_score(y,predicted,average="macro",zero_division=0)),
                confusion=confusion_matrix(y,predicted,labels=CLASSES).tolist(),
                per_class=[dict(precision=float(a),recall=float(b),f1=float(c),support=int(d)) for a,b,c,d in zip(p,r,f,n)])

def export_tree(estimator):
    t=estimator.tree_
    # Array representations preserve the float thresholds and actual leaf probabilities.
    v=t.value[:,0,:]
    return dict(left=t.children_left.tolist(),right=t.children_right.tolist(),
                feature=t.feature.tolist(),threshold=t.threshold.tolist(),
                proba=(v/v.sum(axis=1,keepdims=True)).tolist())

def export_model(name, model):
    if name == "Logistic regression":
        scaler, lr = model.steps[0][1], model.steps[1][1]
        return dict(kind="logistic",mean=scaler.mean_.tolist(),scale=scaler.scale_.tolist(),
                    coef=lr.coef_.tolist(),intercept=lr.intercept_.tolist())
    trees = model.estimators_ if name == "Random forest" else [model]
    return dict(kind="trees",trees=[export_tree(t) for t in trees])

def run(path, output):
    x, profile, traces = read_cycles(path)
    y=profile[:,2]
    train,val,test,groups=split_profiles(profile)
    candidates = {"Majority baseline": DummyClassifier(strategy="most_frequent"),
                  "Logistic regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000, class_weight="balanced",random_state=SEED)),
                  "Decision tree": DecisionTreeClassifier(max_depth=7,min_samples_leaf=6,class_weight="balanced",random_state=SEED),
                  "Random forest": RandomForestClassifier(n_estimators=48,max_depth=8,min_samples_leaf=4,class_weight="balanced_subsample",random_state=SEED,n_jobs=1)}
    rows=[]
    for name, model in candidates.items():
        model.fit(x[train],y[train])
        rows.append(dict(name=name,validation=metrics(y[val],model.predict(x[val]))))
    # Only validation determines winner: hold-out test does not tune model/threshold.
    winner=max(rows[1:],key=lambda row:row["validation"]["macro_f1"])["name"]
    chosen=candidates[winner]
    for row in rows:
        row["test"]=metrics(y[test],candidates[row["name"]].predict(x[test]))
    pred=chosen.predict(x[val])
    base=f1_score(y[val],pred,average="macro")
    rng=np.random.default_rng(SEED)
    importance=[]
    for offset,sensor in enumerate(SENSORS):
        drops=[]
        for _ in range(8):
            perm=x[val].copy()
            sl=slice(offset*4,offset*4+4)
            perm[:,sl]=perm[rng.permutation(len(val)),sl]
            drops.append(float(base-f1_score(y[val],chosen.predict(perm),average="macro")))
        importance.append(dict(sensor=sensor,mean_drop=float(np.mean(drops)),std=float(np.std(drops))))
    importance.sort(key=lambda row:row["mean_drop"],reverse=True)
    # Unsupervised novelty score: mean of top four absolute robust z-scores.
    normal = x[train][y[train]==0]
    center=np.median(normal,axis=0)
    mad=np.median(np.abs(normal-center),axis=0)*1.4826
    scale=np.where(mad>1e-9,mad,np.maximum(normal.std(axis=0),1e-9))
    def novelty(a):
        return np.sort(np.abs((a-center)/scale),axis=1)[:,-4:].mean(axis=1)
    threshold=float(np.quantile(novelty(x[val][y[val]==0]),.95))
    scores=novelty(x[test])
    anomaly=dict(center=center.tolist(),scale=scale.tolist(),threshold=threshold,
                 test=metrics_binary(y[test]>0,scores>threshold,scores))
    # Predefined, evenly spaced held-out examples per true class; not cherry-picked by outcome.
    samples=[]
    for label in CLASSES:
        ix=test[y[test]==label]
        for i in ix[np.linspace(0,len(ix)-1,4,dtype=int)]:
            samples.append(dict(cycle=int(i)+1,actual=int(y[i]),features=x[i].tolist(),
                                probabilities=chosen.predict_proba(x[i:i+1])[0].tolist(),
                                predicted=int(chosen.predict(x[i:i+1])[0]),novelty=float(novelty(x[i:i+1])[0]),
                                traces={s:np.round(t[i],5).tolist() for s,t in traces.items()}))
    payload=dict(schema=1,source="https://doi.org/10.24432/C5CW21",archive_sha256=ARCHIVE_SHA256,
                 sensors=[dict(id=k,name=v[0],unit=v[1],hz=v[2]) for k,v in SENSORS.items()],
                 stats=STATS,classes=["No leakage","Weak leakage","Severe leakage"],
                 split=[dict(name=name,cycles=len(ids),groups=len(set(groups[ids])),class_counts=np.bincount(y[ids],minlength=3).tolist())
                        for name,ids in zip(["Train","Validation","Test"],[train,val,test])],
                 winner=winner,models=rows,model=export_model(winner,chosen),
                 importance=importance,anomaly=anomaly,samples=samples)
    output=Path(output); output.mkdir(parents=True,exist_ok=True)
    (output/"hydraulic-model.json").write_text(json.dumps(payload,separators=(",",":"),allow_nan=False)+"\n")
    print("Winner:",winner)
    for row in rows: print(row["name"],"validation macro F1",round(row["validation"]["macro_f1"],4),"test macro F1",round(row["test"]["macro_f1"],4),"test accuracy",round(row["test"]["accuracy"],4))
    print("Anomaly:",anomaly["test"])

def metrics_binary(actual,pred,score):
    p,r,f,_=precision_recall_fscore_support(actual,pred,average="binary",zero_division=0)
    return dict(precision=float(p),recall=float(r),f1=float(f),roc_auc=float(roc_auc_score(actual,score)),
                confusion=confusion_matrix(actual,pred,labels=[False,True]).tolist())

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive",type=Path,help="Official UCI ZIP, dataset 447")
    parser.add_argument("--out",type=Path,default=Path(__file__).parent)
    args=parser.parse_args()
    run(args.archive,args.out)
