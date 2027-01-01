const {test,expect}=require("@playwright/test");
const evidence=require("./hydraulic-model.json");

test("factory WebGL rendering, geometry inspection and scheduled fault",async ({page})=>{
 const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await page.goto("/index.html");
 await expect(page.locator("#assetList button").first()).toBeVisible();
 await expect.poll(()=>page.locator("#factory").evaluate(c=>c.width)).toBeGreaterThan(100);
 await expect(page.locator("#fallback")).toBeHidden();
 expect(await page.locator("#factory").evaluate(c=>{
  const gl=c.getContext("webgl");return !!gl&&!gl.isContextLost()&&gl.getError()===gl.NO_ERROR;
 })).toBe(true);
 await page.locator("#structureMode").click();
 await expect(page.locator("#inspectHud")).toBeVisible();
 await expect(page.locator("#partsList button").first()).toBeVisible();
 await page.locator("#assembled").click();
 await expect(page.locator("#assembled")).toHaveClass(/selected/);
 await page.locator("#exploded").click();
 await expect(page.locator("#exploded")).toHaveClass(/selected/);
 await page.locator("#facilityMode").click();
 await page.locator("#demoButtons button").first().click();
 await page.locator("#runTop").click();
 await expect(page.locator("#exportReport")).toBeEnabled();
 await page.locator("#playLine").click();
 await page.locator("#timeline").evaluate(el=>{el.value="4";el.dispatchEvent(new Event("input",{bubbles:true}));});
 await expect(page.locator("#timelineTime")).toContainText("4.0");
 await expect(page.locator("#cmpFault")).not.toHaveText("—");
 await page.locator("#plantHeader").scrollIntoViewIfNeeded();
 await page.locator("[data-plant='1']").click();
 await expect(page.locator("#plantHeader")).toContainText(/Automobile/i);
 await expect(page.locator("#fallback")).toBeHidden();
 expect(errors).toEqual([]);
});

test("canvas polygon fallback renders when WebGL is deliberately unavailable",async({page})=>{
 const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await page.addInitScript(()=>{
  const native=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind,...args){
   if(kind==="webgl"||kind==="webgl2"||kind==="experimental-webgl")return null;
   return native.call(this,kind,...args);
  };
 });
 await page.goto("/index.html");
 await expect(page.locator("#fallback")).toBeVisible();
 await expect.poll(()=>page.locator("#fallback").evaluate(c=>{
  const ctx=c.getContext("2d"),p=ctx.getImageData(0,0,c.width,c.height).data;
  for(let i=3;i<p.length;i+=4){if(p[i]>0)return true;}return false;
 })).toBe(true);
 await page.locator("#structureMode").click();
 await expect(page.locator("#partsList button").first()).toBeVisible();
 expect(errors).toEqual([]);
});

test("measured lab replay reproduces archived values and inference in Chromium",async({page})=>{
 const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await page.goto("/hydraulic-lab.html");
 await expect(page.locator("#content")).toBeVisible();
 await expect(page.locator("#accuracy")).toHaveText("98.4%");
 await expect(page.locator("#pred")).toHaveText(evidence.classes[evidence.samples[0].predicted]);
 await page.locator("#replayReset").click();
 await expect(page.locator("#replayClock")).toHaveText("1 / 60 s");
 const first=evidence.samples[0],sensor=evidence.sensors[0];
 await expect(page.locator("#sensorReadouts .sensor-readout").first()).toContainText(first.traces[sensor.id][0].toFixed(3));
 await page.locator("#replayStep").click();
 await expect(page.locator("#replayClock")).toHaveText("2 / 60 s");
 await page.locator("#replaySpeed").selectOption("4");
 await page.locator("#replayPlay").click();
 await expect.poll(async()=>Number(await page.locator("#replaySeek").inputValue())).toBeGreaterThan(2);
 await page.locator("#replayPlay").click();
 const paused=await page.locator("#replaySeek").inputValue();
 await expect(page.locator("#replayState")).toHaveText("Paused recorded cycle");
 await page.waitForTimeout(450);
 expect(await page.locator("#replaySeek").inputValue()).toEqual(paused);
 await page.locator("#replaySeek").evaluate(el=>{el.value="60";el.dispatchEvent(new Event("input",{bubbles:true}));});
 await expect(page.locator("#replayStep")).toBeDisabled();
 await expect(page.locator("#trace polyline")).toHaveAttribute("points",/ /);
 await page.locator("#cycle").selectOption("8");
 await expect(page.locator("#pred")).toHaveText(evidence.classes[evidence.samples[8].predicted]);
 await page.locator("#sensor").selectOption("VS1");
 await expect(page.locator("#traceInfo")).toContainText("Vibration");
 await expect(page.locator("#sensorReadouts .sensor-readout")).toHaveCount(6);
 await expect(page.locator("#replayClock")).toHaveText("60 / 60 s");
 await page.getByRole("link",{name:"← Factory studio"}).click();
 await expect(page).toHaveURL(/index.html$/);
 expect(errors).toEqual([]);
});
