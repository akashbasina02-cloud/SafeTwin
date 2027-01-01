const { defineConfig }=require("@playwright/test");
module.exports=defineConfig({
 testMatch:"browser.spec.cjs",timeout:60000,workers:1,
 use:{baseURL:"http://127.0.0.1:8768",headless:true,viewport:{width:1440,height:960},
  launchOptions:{args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]}},
 webServer:{command:"python -m http.server 8768 --bind 127.0.0.1",url:"http://127.0.0.1:8768/index.html",reuseExistingServer:false,timeout:30000}
});
