/* 直接从站点的动作、矢量图与解剖数据生成独立图册。无浏览器依赖。 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import assert from "node:assert/strict";

const root = fileURLToPath(new URL("../../",import.meta.url));
const context = vm.createContext({window:{}});
for (const name of [..."abcdef"].map(c=>"data-exercises-"+c).concat(
  ["data-muscles-map","anatomy-atlas","ex-art-atlas","studio"])) {
  vm.runInContext(fs.readFileSync(path.join(root,"assets/js",name+".js"),"utf8"),context,{filename:name});
}
const {FIT_EXERCISES:all, IG_ATLAS_ART:atlas, IG_STUDIO:art} = context.window;
const target = process.argv[2];
if(target) {
  if (fs.existsSync(target) && fs.readdirSync(target).length) throw Error("请选择一个新的空目录");
  fs.mkdirSync(target,{recursive:true});
}
const drawings=new Set(), index=[];
let count=0;
for (const exercise of all) {
  const id=exercise.id;
  const move=art.library[id];
  assert.ok(move, "缺少动作图 "+id);
  assert.ok(move.labels.length>=2);
  for(let i=0;i<move.labels.length;i++){
    assert.ok(move.labels[i]);
    assert.notEqual(move.draw(i),move.draw(i+1===move.labels.length ? 0 : i+1), id+" 相邻画面重复");
    count++;
  }
  assert.ok(!drawings.has(art.frames(id)),id+" 重复使用同一对帧");
  drawings.add(art.frames(id));
  const panels=atlas.for(exercise).match(/<svg\b[\s\S]*?<\/svg>/g);
  assert.equal(panels.length,2,id);
  const card=art.poster(exercise,panels);
  assert.doesNotMatch(card,/undefined|NaN|Infinity|<script|<image|onload=/i);
  assert.match(card,/data-hot="1"/);
  assert.equal((card.match(/<svg /g)||[]).length,3);
  if(!target) continue;
  const file=String(index.length+1).padStart(2,"0")+"-"+id+".svg";
  fs.writeFileSync(path.join(target,file),card);
  const escape=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  index.push('<article><a href="'+file+'"><img alt="'+escape(exercise.name)+'" src="'+file+'"></a><p>'+escape(exercise.dose)+'</p><ol>'
    +exercise.tips.map(t=>"<li>"+escape(t)+"</li>").join("")+"</ol></article>");
}
if(target){
  fs.writeFileSync(path.join(target,"index.html"),`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>铁引力 · 动作图册</title>
<style>
body{max-width:1400px;margin:auto;padding:28px;background:#101317;color:#eff3f5;font:16px/1.7 system-ui,sans-serif}
h1,p{color:#cefc45}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:20px}
article{padding:15px;background:#1d2227;border-radius:16px;break-inside:avoid}img{display:block;width:100%}
ol{padding-left:22px}footer{margin-top:25px}a{color:inherit}
@media print{body{color:black;background:white}h1,p{color:black}main{display:block}article{background:white;break-before:page}img{max-height:64vh}}
</style></head><body><h1>铁引力　/　动作图册</h1>
<p>IRON GRAVITY　02　·　${all.length} 个动作</p>
点击图卡查看独立 SVG。亮红表示目标肌群，暗红表示参与肌群。图示为简化的阶段对照，不能替代现场技术指导。
<main>${index.join("\n")}</main><footer>肌群路径源自 @emmorts/body-muscles v2.1.1，经裁剪与重组。详见 <a href="docs/licenses/body-muscles-LICENSE.txt">Apache 许可</a> 和 <a href="LICENSE-CONTENT.md">内容许可说明</a>。</footer></body></html>`);
  for(const file of ["LICENSE","LICENSE-CONTENT.md","docs/licenses/body-muscles-LICENSE.txt"]){
    fs.mkdirSync(path.dirname(path.join(target,file)),{recursive:true});
    fs.copyFileSync(path.join(root,file),path.join(target,file));
  }
}
console.log("动作图册通过 · "+drawings.size+" 个动作 / "+count+" 个阶段 / "+all.length+" 张独立 SVG");
