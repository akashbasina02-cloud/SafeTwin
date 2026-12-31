"""Reproducible supervised diagnostic classification from fictional samples only.

The labels describe the synthetic data-generation conditions, not observed
industrial failures. Separate deterministic seeds generate train/test/shift sets.
Model scores are not calibrated probabilities of real failures.
"""
from pathlib import Path
import json
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, classification_report
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline

NAMES=['Nominal pattern','Mechanical overload','Thermal anomaly','Vibration anomaly','Wear degradation','Combined abnormality']
FIELDS=['load','heat','vibration','wear']
MEANS=np.array([[28,25,20,17],[76,49,41,27],[43,79,33,29],[42,38,79,35],[39,36,51,78],[74,73,70,65]],dtype=float)
# Deliberately overlapping, correlated features; no deterministic label from a warning threshold.
CORR=np.array([[1,.36,.28,.16],[.36,1,.20,.20],[.28,.20,1,.40],[.16,.20,.40,1]])
def samples(n,seed,shift=False):
    rng=np.random.default_rng(seed)
    y=np.repeat(np.arange(len(NAMES)),n)
    x=[]
    for label in y:
        mean=MEANS[label].copy()
        if label:
            grade=rng.uniform(.58,1.19) if not shift else rng.uniform(.35,1.16)
            mean=MEANS[0]+grade*(mean-MEANS[0])
        sigma=13 if not shift else 18
        sample=rng.multivariate_normal(mean,CORR*sigma**2)
        if shift: sample=sample+np.array([5,-3,4,2])
        x.append(np.clip(sample,0,100))
    x=np.array(x); order=rng.permutation(len(y))
    return x[order],y[order]
train_x,train_y=samples(600,20261231)
test_x,test_y=samples(150,20270101)
shift_x,shift_y=samples(150,20270102,True)
model=make_pipeline(StandardScaler(),LogisticRegression(max_iter=2000,C=1.0,random_state=17))
model.fit(train_x,train_y)
s,lr=model.steps[0][1],model.steps[1][1]
def metrics(x,y):
    pred=model.predict(x)
    report=classification_report(y,pred,target_names=NAMES,output_dict=True,zero_division=0)
    return {'count':int(len(y)),'accuracy':float(accuracy_score(y,pred)),'confusion':confusion_matrix(y,pred,labels=range(len(NAMES))).tolist(),'class_metrics':[{'label':n,'precision':report[n]['precision'],'recall':report[n]['recall'],'f1':report[n]['f1-score'],'support':int(report[n]['support'])} for n in NAMES],'macro_f1':report['macro avg']['f1-score']}
payload={'model':'Multiclass logistic regression','features':FIELDS,'labels':NAMES,'train_count':int(len(train_y)),'mean':s.mean_.tolist(),'scale':s.scale_.tolist(),'weights':lr.coef_.tolist(),'bias':lr.intercept_.tolist(),'test':metrics(test_x,test_y),'stress':metrics(shift_x,shift_y),'limitations':'Synthetic data only; shifted stress test adds noise and weaker signals. Scores are not calibrated real-world failure probabilities. No industrial validation.'}
out=Path(__file__).resolve().parent
(out/'ai-model.js').write_text('const AI_MODEL = '+json.dumps(payload,separators=(',',':'))+';\n')
(out/'model-card.json').write_text(json.dumps({k:v for k,v in payload.items() if k not in ['weights','bias','mean','scale']},indent=2)+'\n')
print('train',payload['train_count'],'test',payload['test']['count'],'accuracy',payload['test']['accuracy'],'shifted accuracy',payload['stress']['accuracy'])
