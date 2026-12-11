const corpus = [
 ['D01','泵站 E104 告警处理','E104 水泵过载后先停机，检查电流与叶轮卡滞，再按复位流程恢复。','pump'],
 ['D02','泵站 E107 告警处理','E107 水泵空载，核对水位与进水条件，不执行自动复位。','pump'],
 ['D03','S-03 站通信故障','站点 S-03 无法上传，核对网关心跳、交换机端口与通讯日志。','network'],
 ['D04','监测数据延迟与断点','设备掉线后查看最新采样时间与网关心跳；采样滞后单独标记，不把未知记成零。','network'],
 ['D05','设备在线率口径','在线率 = 在线台数 ÷ 设备总台数。总数须大于零，两个参数均为整数。','metric'],
 ['D06','任务完成率统计口径','同一任务的重复上报去重；有有效发起才计入分母，30 分钟内成功才计为完成。','metric'],
 ['D07','工具输入缺参处理','未提供必要参数时停止调用，向用户追问缺失字段；值域不合法时提示修正。','tool'],
 ['D08','工具执行超时复核','下游调用超过阈值时区分网络超时与接口失败，记录调用状态与耗时。','tool'],
 ['D09','灌溉净需水与渠首供水','以作物蒸散减有效降雨估净需水，再用输配效率换算渠首供水。','irrigation'],
 ['D10','缺测与异常值质检','把缺测、无效、真实零分开；按原始时间戳与数据来源追溯。','quality'],
 ['D11','版本记录与引用规则','答案引用文档标题与章节；无法找到适用材料时说明缺乏依据。','citations'],
 ['D12','人工复核与工单指派','指派工单前核对站点与审批人，复核人员确认任务后方可处理。','tool'],
 ['D13','灌区配水最低保障','在总供水量和各单元需求上限下分配；不可达时显式显示保障比例。','irrigation'],
 ['D14','泵站定期运维','日常维护记录水泵运行声响、设备温升和巡检周期。','pump'],
 ['D15','数据下载与审计','导出 CSV 前核对统计范围、脱敏字段与下载权限；保留审计记录。','quality'],
 ['D16','设备资产编号与台账','台账维护设备编号、设备类型和验收记录，编号变更需保留映射。','quality'],
].map(([id,title,text,tag])=>({id,title,text,tag}));

// Each question and its relevance labels are public synthetic fixtures, separate from scoring.
export const questions = [
 ['E104 应该怎么处理？','精确编号',['D01']],
 ['E107 如何复位？','精确编号',['D02']],
 ['S-03 报不上来数据怎么办？','精确编号',['D03']],
 ['机器心跳断了，采样不再更新怎么排查？','同义改写',['D03','D04']],
 ['上线设备占比怎么算？','同义改写',['D05']],
 ['用户没说全就能执行接口吗？','同义改写',['D07']],
 ['任务成功比率的分子分母怎么定？','同义改写',['D06']],
 ['把田里要补的水换算成供水量怎么做？','同义改写',['D09']],
 ['供水不够时如何处理最低保障？','业务主题',['D13']],
 ['没采到的数据可以当 0 吗，怎么记录？','业务主题',['D04','D10']],
 ['答案怎样关联出处，找不到怎么办？','业务主题',['D11']],
 ['接口一直挂起，日志看哪些字段？','业务主题',['D08']],
 ['工单提交前需要找谁确认？','业务主题',['D12']],
 ['导出之前哪些字段需要做权限检查？','业务主题',['D15']],
 ['E999 故障怎么修复？','无证据',['']],
 ['会议室门锁的密码是什么？','无证据',['']],
].map(([text,kind,ids])=>({text,kind,ids:ids.filter(Boolean)}));

const lex = s=>{
 const z=s.toLowerCase().match(/[a-z]+-?[0-9]+|[a-z]+|\d+|[\p{Script=Han}]+/gu)||[];
 return z.flatMap(t=>/^[\p{Script=Han}]+$/u.test(t)?(t.length<2?[t]:Array.from({length:t.length-1},(_,i)=>t.slice(i,i+2))):[t]);
};
const concepts=[
 ['network',/站点|通讯|通信|心跳|上传|报不上来|掉线|不再更新|采样滞后|网关/],
 ['online',/在线率|在线台数|上线设备占比|设备总台数/],
 ['completion',/任务完成率|任务成功比率|有效发起|分子分母|重复上报/],
 ['missing',/缺参|缺失字段|必要参数|没说全|追问/],
 ['timeout',/执行超时|调用状态|一直挂起|执行耗时|接口失败|网络超时/],
 ['water',/净需水|作物蒸散|田里要补|渠首供水|有效降雨/],
 ['floor',/最低保障|供水不够|分配比例|供水量上限/],
 ['quality',/缺测|没采到|真实零|记成零|当 0|无效值|原始时间戳|最新采样/],
 ['cite',/引用|出处|适用材料|找不到|缺乏依据/],
 ['ticket',/工单|审批人|复核人员/],
 ['export',/导出|下载权限|脱敏字段|审计/],
 ];
const topicFor={network:'network',online:'metric',completion:'metric',missing:'tool',timeout:'tool',water:'irrigation',floor:'irrigation',quality:'quality',cite:'citations',ticket:'tool',export:'quality'};
const found=s=>concepts.filter(([,r])=>r.test(s)).map(([k])=>k);
const counts=xs=>xs.reduce((m,t)=>m.set(t,(m.get(t)||0)+1),new Map());
const runs=corpus.map(d=>{const text=d.title+' '+d.title+' '+d.text;const tok=lex(text);return {...d,tok,tf:counts(tok),expanded:counts([...tok,...found(text).flatMap(t=>Array(4).fill('@'+t))])}});
const N=runs.length,avg=runs.reduce((a,d)=>a+d.tok.length,0)/N;
const df=counts(runs.flatMap(d=>[...d.tf.keys()]));
const idf=t=>Math.log(1+(N-(df.get(t)||0)+.5)/((df.get(t)||0)+.5));
const sort=(scores,limit=5)=>scores.filter(r=>r.score>1e-8).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,limit);
const lexical=q=>sort(runs.map(d=>({id:d.id,score:[...new Set(lex(q))].reduce((s,t)=>{const f=d.tf.get(t)||0;return s+(f?idf(t)*f*2.2/(f+1.2*(.25+.75*d.tok.length/avg)):0)},0)})));
const vocab=q=>{const a=counts([...lex(q),...found(q).flatMap(t=>Array(4).fill('@'+t))]);return sort(runs.map(d=>{const b=d.expanded,dot=[...a].reduce((s,[t,w])=>s+w*(b.get(t)||0),0);const norm=m=>Math.sqrt([...m.values()].reduce((s,n)=>s+n*n,0));return {id:d.id,score:dot/(norm(a)*norm(b)||1)};}));};
const meta=q=>{const ks=found(q),tags=new Set(ks.map(k=>topicFor[k]));if(!tags.size)return [];return sort(runs.filter(d=>tags.has(d.tag)).map(d=>({id:d.id,score:1+found(d.title+' '+d.text).filter(k=>ks.includes(k)).length})));};
const exactId=q=>q.toLowerCase().match(/\b(?:e\d{3}|s-\d{2})\b/g)||[];
export const strategies=[
 ['single','单路 BM25'],['parallel','固定三路 + RRF'],['gated','编号直达 + 三路兜底']
];
export function retrieve(q,mode){
 const evaluated={};const codes=exactId(q);
 const record=(name,fn)=>{evaluated[name]=fn(q);return evaluated[name]};
 const ranked=record('BM25',lexical);
 let merged=ranked.slice(0,3),path='单路候选',checked=runs.length;
 if(mode!=='single'){
  const exact=codes.length===1?runs.filter(d=>lex(d.title).includes(codes[0])):[];
  if(mode==='gated'&&exact.length===1){
   merged=[{id:exact[0].id,score:1}];path='唯一编号直达';
  }else if(mode==='gated'&&codes.length===1&&exact.length===0){
   merged=[];path='编号未找到：不猜测';
  }else{
   const lane2=record('术语扩展向量',vocab),lane3=record('元数据过滤',meta);
   checked+=runs.length;
   const scores=new Map();
   for(const rs of [ranked,lane2,lane3])rs.forEach(({id},i)=>scores.set(id,(scores.get(id)||0)+1/(60+i+1)));
   merged=sort([...scores].map(([id,score])=>({id,score})),3);
   path='三路候选 RRF 合并';
  }
 }
 const lookup=id=>corpus.find(d=>d.id===id);
 const lists=Object.entries(evaluated).map(([name,x])=>({name,ids:x.map(d=>d.id)}));
 return {path,lists,routeCount:lists.length,rawCandidates:lists.reduce((n,x)=>n+x.ids.length,0),checked,docs:merged.map(({id,score})=>({...lookup(id),score}))};
}
export function summarize(mode,fixtures=questions){
 const results=fixtures.map(q=>({...q,...retrieve(q.text,mode)}));
 const avg=(xs,fn)=>xs.length?xs.reduce((s,r)=>s+fn(r),0)/xs.length:0;
 const positive=results.filter(q=>q.ids.length),negative=results.filter(q=>!q.ids.length);
 return {n:results.length,positive:positive.length,negative:negative.length,
  recall:avg(positive,r=>r.docs.filter(d=>r.ids.includes(d.id)).length/r.ids.length),
  mrr:avg(positive,r=>{const i=r.docs.findIndex(d=>r.ids.includes(d.id));return i<0?0:1/(i+1)}),
  refused:avg(negative,r=>Number(!r.docs.length)),
  routes:avg(results,r=>r.routeCount),
  candidates:avg(results,r=>r.rawCandidates),
 };
}
