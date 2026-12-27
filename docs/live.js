// Private in-tab inference. No image bytes are sent over the network.
(()=>{
'use strict';
const el=id=>document.getElementById(id),status=t=>el('liveStatus').textContent=t;
let source=null,input=null,worker=null,download='',epoch=0,limit=128,crop=false,ox=0,oy=0,running=false;
// The file never enters a deserializer. Read only verified, uncompressed float32 spans.
const spans=[["to_feat.weight",126144,3240,[30,3,3,3]],["to_feat.bias",129472,120,[]],["feats.0.cust.pe.weight",404416,1080,[30,1,3,3]],["feats.0.cust.pe.bias",680128,120,[]],["feats.0.cust.norm1.norm.weight",1215424,120,[]],["feats.0.cust.norm1.norm.bias",1529728,120,[]],["feats.0.cust.attn.to_q.weight",1801920,3600,[]],["feats.0.cust.attn.to_q.bias",2086592,120,[]],["feats.0.cust.attn.to_k.weight",2585856,3600,[]],["feats.0.cust.attn.to_k.bias",2611584,120,[]],["feats.0.cust.attn.to_v.weight",129664,3600,[]],["feats.0.cust.attn.to_v.bias",149376,120,[]],["feats.0.cust.attn.proj.weight",175360,3600,[]],["feats.0.cust.attn.proj.bias",187008,120,[]],["feats.0.cust.attn.gate_proj.weight",214912,3600,[]],["feats.0.cust.attn.gate_proj.bias",266944,120,[]],["feats.0.cust.norm2.norm.weight",286656,120,[]],["feats.0.cust.norm2.norm.bias",309120,120,[]],["feats.0.cust.ffn.fc1.weight",317120,7200,[]],["feats.0.cust.ffn.fc1.bias",358272,240,[]],["feats.0.cust.ffn.dwconv.depthwise_conv.weight",405568,6000,[60,1,5,5]],["feats.0.cust.ffn.dwconv.depthwise_conv.bias",427648,240,[]],["feats.0.cust.ffn.fc2.weight",450240,7200,[]],["feats.0.cust.ffn.fc2.bias",479552,120,[]],["feats.0.meda.norm1.norm.weight",506496,120,[]],["feats.0.meda.norm1.norm.bias",548928,120,[]],["feats.0.meda.norm2.norm.weight",568832,120,[]],["feats.0.meda.norm2.norm.bias",585024,120,[]],["feats.0.meda.lth.scale",609792,120,[]],["feats.0.meda.lth.error_refiner.0.weight",665536,1080,[30,1,3,3]],["feats.0.meda.lth.error_refiner.2.weight",680320,3600,[30,30,1,1]],["feats.0.meda.lth.error_refiner.2.bias",706240,120,[]],["feats.0.meda.lth.gate_gen.0.weight",719936,1680,[7,60,1,1]],["feats.0.meda.lth.gate_gen.0.bias",743744,28,[]],["feats.0.meda.lth.gate_gen.2.weight",799424,28,[1,7,1,1]],["feats.0.meda.lth.gate_gen.2.bias",815552,4,[]],["feats.0.meda.attn.qkv.weight",841472,10800,[]],["feats.0.meda.attn.gate.weight",860288,3600,[]],["feats.0.meda.attn.gate.bias",891712,120,[]],["feats.0.meda.attn.proj.weight",1199104,3600,[]],["feats.0.meda.attn.pe.weight",1215616,1080,[30,1,3,3]],["feats.0.meda.attn.pe.bias",1232768,120,[]],["feats.0.meda.ffn.fc1.weight",1255232,7200,[]],["feats.0.meda.ffn.fc1.bias",1284544,240,[]],["feats.0.meda.ffn.dwconv.depthwise_conv.weight",1311616,6000,[60,1,5,5]],["feats.0.meda.ffn.dwconv.depthwise_conv.bias",1359936,240,[]],["feats.0.meda.ffn.fc2.weight",1379968,7200,[]],["feats.0.meda.ffn.fc2.bias",1403264,120,[]],["feats.0.mid_conv.weight",1428032,32400,[30,30,3,3]],["feats.0.mid_conv.bias",1516096,120,[]],["feats.1.cust.pe.weight",1529920,1080,[30,1,3,3]],["feats.1.cust.pe.bias",1553280,120,[]],["feats.1.cust.norm1.norm.weight",1566976,120,[]],["feats.1.cust.norm1.norm.bias",1589184,120,[]],["feats.1.cust.attn.to_q.weight",1644928,3600,[]],["feats.1.cust.attn.to_q.bias",1664640,120,[]],["feats.1.cust.attn.to_k.weight",1690624,3600,[]],["feats.1.cust.attn.to_k.bias",1702272,120,[]],["feats.1.cust.attn.to_v.weight",1730176,3600,[]],["feats.1.cust.attn.to_v.bias",1782208,120,[]],["feats.1.cust.attn.proj.weight",1805632,3600,[]],["feats.1.cust.attn.proj.bias",1831616,120,[]],["feats.1.cust.attn.gate_proj.weight",1839616,3600,[]],["feats.1.cust.attn.gate_proj.bias",1877184,120,[]],["feats.1.cust.norm2.norm.weight",1923200,120,[]],["feats.1.cust.norm2.norm.bias",1939392,120,[]],["feats.1.cust.ffn.fc1.weight",1961856,7200,[]],["feats.1.cust.ffn.fc1.bias",1991168,240,[]],["feats.1.cust.ffn.dwconv.depthwise_conv.weight",2018240,6000,[60,1,5,5]],["feats.1.cust.ffn.dwconv.depthwise_conv.bias",2066560,240,[]],["feats.1.cust.ffn.fc2.weight",2086784,7200,[]],["feats.1.cust.ffn.fc2.bias",2110080,120,[]],["feats.1.meda.norm1.norm.weight",2134848,120,[]],["feats.1.meda.norm1.norm.bias",2190592,120,[]],["feats.1.meda.norm2.norm.weight",2204224,120,[]],["feats.1.meda.norm2.norm.bias",2226624,120,[]],["feats.1.meda.lth.scale",2240320,120,[]],["feats.1.meda.lth.error_refiner.0.weight",2262528,1080,[30,1,3,3]],["feats.1.meda.lth.error_refiner.2.weight",2448192,3600,[30,30,1,1]],["feats.1.meda.lth.error_refiner.2.bias",2585664,120,[]],["feats.1.meda.lth.gate_gen.0.weight",2589568,1680,[7,60,1,1]],["feats.1.meda.lth.gate_gen.0.bias",2591360,28,[]],["feats.1.meda.lth.gate_gen.2.weight",2591488,28,[1,7,1,1]],["feats.1.meda.lth.gate_gen.2.bias",2591616,4,[]],["feats.1.meda.attn.qkv.weight",2591744,10800,[]],["feats.1.meda.attn.gate.weight",2602624,3600,[]],["feats.1.meda.attn.gate.bias",2606336,120,[]],["feats.1.meda.attn.proj.weight",2606528,3600,[]],["feats.1.meda.attn.pe.weight",2610240,1080,[30,1,3,3]],["feats.1.meda.attn.pe.bias",2611392,120,[]],["feats.1.meda.ffn.fc1.weight",2611776,7200,[]],["feats.1.meda.ffn.fc1.bias",2619072,240,[]],["feats.1.meda.ffn.dwconv.depthwise_conv.weight",2619392,6000,[60,1,5,5]],["feats.1.meda.ffn.dwconv.depthwise_conv.bias",2625472,240,[]],["feats.1.meda.ffn.fc2.weight",2625792,7200,[]],["feats.1.meda.ffn.fc2.bias",2633088,120,[]],["feats.1.mid_conv.weight",2633280,32400,[30,30,3,3]],["feats.1.mid_conv.bias",2665792,120,[]],["feats.2.cust.pe.weight",2665984,1080,[30,1,3,3]],["feats.2.cust.pe.bias",2667136,120,[]],["feats.2.cust.norm1.norm.weight",133376,120,[]],["feats.2.cust.norm1.norm.bias",133568,120,[]],["feats.2.cust.attn.to_q.weight",133760,3600,[]],["feats.2.cust.attn.to_q.bias",137472,120,[]],["feats.2.cust.attn.to_k.weight",137664,3600,[]],["feats.2.cust.attn.to_k.bias",141376,120,[]],["feats.2.cust.attn.to_v.weight",141568,3600,[]],["feats.2.cust.attn.to_v.bias",145280,120,[]],["feats.2.cust.attn.proj.weight",145472,3600,[]],["feats.2.cust.attn.proj.bias",149184,120,[]],["feats.2.cust.attn.gate_proj.weight",149568,3600,[]],["feats.2.cust.attn.gate_proj.bias",153280,120,[]],["feats.2.cust.norm2.norm.weight",153472,120,[]],["feats.2.cust.norm2.norm.bias",153664,120,[]],["feats.2.cust.ffn.fc1.weight",153856,7200,[]],["feats.2.cust.ffn.fc1.bias",161152,240,[]],["feats.2.cust.ffn.dwconv.depthwise_conv.weight",161472,6000,[60,1,5,5]],["feats.2.cust.ffn.dwconv.depthwise_conv.bias",167552,240,[]],["feats.2.cust.ffn.fc2.weight",167872,7200,[]],["feats.2.cust.ffn.fc2.bias",175168,120,[]],["feats.2.meda.norm1.norm.weight",179072,120,[]],["feats.2.meda.norm1.norm.bias",179264,120,[]],["feats.2.meda.norm2.norm.weight",179456,120,[]],["feats.2.meda.norm2.norm.bias",179648,120,[]],["feats.2.meda.lth.scale",179840,120,[]],["feats.2.meda.lth.error_refiner.0.weight",180032,1080,[30,1,3,3]],["feats.2.meda.lth.error_refiner.2.weight",181184,3600,[30,30,1,1]],["feats.2.meda.lth.error_refiner.2.bias",184896,120,[]],["feats.2.meda.lth.gate_gen.0.weight",185088,1680,[7,60,1,1]],["feats.2.meda.lth.gate_gen.0.bias",186880,28,[]],["feats.2.meda.lth.gate_gen.2.weight",187200,28,[1,7,1,1]],["feats.2.meda.lth.gate_gen.2.bias",187328,4,[]],["feats.2.meda.attn.qkv.weight",187456,10800,[]],["feats.2.meda.attn.gate.weight",198336,3600,[]],["feats.2.meda.attn.gate.bias",202048,120,[]],["feats.2.meda.attn.proj.weight",202240,3600,[]],["feats.2.meda.attn.pe.weight",205952,1080,[30,1,3,3]],["feats.2.meda.attn.pe.bias",207104,120,[]],["feats.2.meda.ffn.fc1.weight",207296,7200,[]],["feats.2.meda.ffn.fc1.bias",214592,240,[]],["feats.2.meda.ffn.dwconv.depthwise_conv.weight",218624,6000,[60,1,5,5]],["feats.2.meda.ffn.dwconv.depthwise_conv.bias",224704,240,[]],["feats.2.meda.ffn.fc2.weight",225024,7200,[]],["feats.2.meda.ffn.fc2.bias",232320,120,[]],["feats.2.mid_conv.weight",232512,32400,[30,30,3,3]],["feats.2.mid_conv.bias",265024,120,[]],["feats.3.cust.pe.weight",265216,1080,[30,1,3,3]],["feats.3.cust.pe.bias",266368,120,[]],["feats.3.cust.norm1.norm.weight",266560,120,[]],["feats.3.cust.norm1.norm.bias",266752,120,[]],["feats.3.cust.attn.to_q.weight",267136,3600,[]],["feats.3.cust.attn.to_q.bias",270848,120,[]],["feats.3.cust.attn.to_k.weight",271040,3600,[]],["feats.3.cust.attn.to_k.bias",274752,120,[]],["feats.3.cust.attn.to_v.weight",274944,3600,[]],["feats.3.cust.attn.to_v.bias",278656,120,[]],["feats.3.cust.attn.proj.weight",278848,3600,[]],["feats.3.cust.attn.proj.bias",282560,120,[]],["feats.3.cust.attn.gate_proj.weight",282752,3600,[]],["feats.3.cust.attn.gate_proj.bias",286464,120,[]],["feats.3.cust.norm2.norm.weight",286848,120,[]],["feats.3.cust.norm2.norm.bias",287040,120,[]],["feats.3.cust.ffn.fc1.weight",287232,7200,[]],["feats.3.cust.ffn.fc1.bias",294528,240,[]],["feats.3.cust.ffn.dwconv.depthwise_conv.weight",294848,6000,[60,1,5,5]],["feats.3.cust.ffn.dwconv.depthwise_conv.bias",300928,240,[]],["feats.3.cust.ffn.fc2.weight",301248,7200,[]],["feats.3.cust.ffn.fc2.bias",308544,120,[]],["feats.3.meda.norm1.norm.weight",308736,120,[]],["feats.3.meda.norm1.norm.bias",308928,120,[]],["feats.3.meda.norm2.norm.weight",309312,120,[]],["feats.3.meda.norm2.norm.bias",309504,120,[]],["feats.3.meda.lth.scale",309696,120,[]],["feats.3.meda.lth.error_refiner.0.weight",309888,1080,[30,1,3,3]],["feats.3.meda.lth.error_refiner.2.weight",311040,3600,[30,30,1,1]],["feats.3.meda.lth.error_refiner.2.bias",314752,120,[]],["feats.3.meda.lth.gate_gen.0.weight",314944,1680,[7,60,1,1]],["feats.3.meda.lth.gate_gen.0.bias",316736,28,[]],["feats.3.meda.lth.gate_gen.2.weight",316864,28,[1,7,1,1]],["feats.3.meda.lth.gate_gen.2.bias",316992,4,[]],["feats.3.meda.attn.qkv.weight",324416,10800,[]],["feats.3.meda.attn.gate.weight",335296,3600,[]],["feats.3.meda.attn.gate.bias",339008,120,[]],["feats.3.meda.attn.proj.weight",339200,3600,[]],["feats.3.meda.attn.pe.weight",342912,1080,[30,1,3,3]],["feats.3.meda.attn.pe.bias",344064,120,[]],["feats.3.meda.ffn.fc1.weight",344256,7200,[]],["feats.3.meda.ffn.fc1.bias",351552,240,[]],["feats.3.meda.ffn.dwconv.depthwise_conv.weight",351872,6000,[60,1,5,5]],["feats.3.meda.ffn.dwconv.depthwise_conv.bias",357952,240,[]],["feats.3.meda.ffn.fc2.weight",358592,7200,[]],["feats.3.meda.ffn.fc2.bias",365888,120,[]],["feats.3.mid_conv.weight",366080,32400,[30,30,3,3]],["feats.3.mid_conv.bias",398592,120,[]],["feats.4.cust.pe.weight",398784,1080,[30,1,3,3]],["feats.4.cust.pe.bias",399936,120,[]],["feats.4.cust.norm1.norm.weight",400128,120,[]],["feats.4.cust.norm1.norm.bias",400320,120,[]],["feats.4.cust.attn.to_q.weight",400512,3600,[]],["feats.4.cust.attn.to_q.bias",404224,120,[]],["feats.4.cust.attn.to_k.weight",411648,3600,[]],["feats.4.cust.attn.to_k.bias",415360,120,[]],["feats.4.cust.attn.to_v.weight",415552,3600,[]],["feats.4.cust.attn.to_v.bias",419264,120,[]],["feats.4.cust.attn.proj.weight",419456,3600,[]],["feats.4.cust.attn.proj.bias",423168,120,[]],["feats.4.cust.attn.gate_proj.weight",423360,3600,[]],["feats.4.cust.attn.gate_proj.bias",427072,120,[]],["feats.4.cust.norm2.norm.weight",427264,120,[]],["feats.4.cust.norm2.norm.bias",427456,120,[]],["feats.4.cust.ffn.fc1.weight",427968,7200,[]],["feats.4.cust.ffn.fc1.bias",435264,240,[]],["feats.4.cust.ffn.dwconv.depthwise_conv.weight",435584,6000,[60,1,5,5]],["feats.4.cust.ffn.dwconv.depthwise_conv.bias",441664,240,[]],["feats.4.cust.ffn.fc2.weight",441984,7200,[]],["feats.4.cust.ffn.fc2.bias",449280,120,[]],["feats.4.meda.norm1.norm.weight",449472,120,[]],["feats.4.meda.norm1.norm.bias",449664,120,[]],["feats.4.meda.norm2.norm.weight",449856,120,[]],["feats.4.meda.norm2.norm.bias",450048,120,[]],["feats.4.meda.lth.scale",457536,120,[]],["feats.4.meda.lth.error_refiner.0.weight",457728,1080,[30,1,3,3]],["feats.4.meda.lth.error_refiner.2.weight",458880,3600,[30,30,1,1]],["feats.4.meda.lth.error_refiner.2.bias",462592,120,[]],["feats.4.meda.lth.gate_gen.0.weight",462784,1680,[7,60,1,1]],["feats.4.meda.lth.gate_gen.0.bias",464576,28,[]],["feats.4.meda.lth.gate_gen.2.weight",464704,28,[1,7,1,1]],["feats.4.meda.lth.gate_gen.2.bias",464832,4,[]],["feats.4.meda.attn.qkv.weight",464960,10800,[]],["feats.4.meda.attn.gate.weight",475840,3600,[]],["feats.4.meda.attn.gate.bias",479744,120,[]],["feats.4.meda.attn.proj.weight",479936,3600,[]],["feats.4.meda.attn.pe.weight",483648,1080,[30,1,3,3]],["feats.4.meda.attn.pe.bias",484800,120,[]],["feats.4.meda.ffn.fc1.weight",484992,7200,[]],["feats.4.meda.ffn.fc1.bias",492288,240,[]],["feats.4.meda.ffn.dwconv.depthwise_conv.weight",492608,6000,[60,1,5,5]],["feats.4.meda.ffn.dwconv.depthwise_conv.bias",498688,240,[]],["feats.4.meda.ffn.fc2.weight",499008,7200,[]],["feats.4.meda.ffn.fc2.bias",506304,120,[]],["feats.4.mid_conv.weight",506688,32400,[30,30,3,3]],["feats.4.mid_conv.bias",539200,120,[]],["feats.5.cust.pe.weight",539392,1080,[30,1,3,3]],["feats.5.cust.pe.bias",540544,120,[]],["feats.5.cust.norm1.norm.weight",540736,120,[]],["feats.5.cust.norm1.norm.bias",540928,120,[]],["feats.5.cust.attn.to_q.weight",541120,3600,[]],["feats.5.cust.attn.to_q.bias",544832,120,[]],["feats.5.cust.attn.to_k.weight",545024,3600,[]],["feats.5.cust.attn.to_k.bias",548736,120,[]],["feats.5.cust.attn.to_v.weight",549120,3600,[]],["feats.5.cust.attn.to_v.bias",552832,120,[]],["feats.5.cust.attn.proj.weight",553024,3600,[]],["feats.5.cust.attn.proj.bias",556736,120,[]],["feats.5.cust.attn.gate_proj.weight",556928,3600,[]],["feats.5.cust.attn.gate_proj.bias",560640,120,[]],["feats.5.cust.norm2.norm.weight",560832,120,[]],["feats.5.cust.norm2.norm.bias",561024,120,[]],["feats.5.cust.ffn.fc1.weight",561216,7200,[]],["feats.5.cust.ffn.fc1.bias",568512,240,[]],["feats.5.cust.ffn.dwconv.depthwise_conv.weight",569024,6000,[60,1,5,5]],["feats.5.cust.ffn.dwconv.depthwise_conv.bias",575104,240,[]],["feats.5.cust.ffn.fc2.weight",575424,7200,[]],["feats.5.cust.ffn.fc2.bias",582720,120,[]],["feats.5.meda.norm1.norm.weight",582912,120,[]],["feats.5.meda.norm1.norm.bias",583104,120,[]],["feats.5.meda.norm2.norm.weight",583296,120,[]],["feats.5.meda.norm2.norm.bias",583488,120,[]],["feats.5.meda.lth.scale",583680,120,[]],["feats.5.meda.lth.error_refiner.0.weight",583872,1080,[30,1,3,3]],["feats.5.meda.lth.error_refiner.2.weight",585216,3600,[30,30,1,1]],["feats.5.meda.lth.error_refiner.2.bias",588928,120,[]],["feats.5.meda.lth.gate_gen.0.weight",589120,1680,[7,60,1,1]],["feats.5.meda.lth.gate_gen.0.bias",590912,28,[]],["feats.5.meda.lth.gate_gen.2.weight",591040,28,[1,7,1,1]],["feats.5.meda.lth.gate_gen.2.bias",591168,4,[]],["feats.5.meda.attn.qkv.weight",591296,10800,[]],["feats.5.meda.attn.gate.weight",602176,3600,[]],["feats.5.meda.attn.gate.bias",605888,120,[]],["feats.5.meda.attn.proj.weight",606080,3600,[]],["feats.5.meda.attn.pe.weight",609984,1080,[30,1,3,3]],["feats.5.meda.attn.pe.bias",611136,120,[]],["feats.5.meda.ffn.fc1.weight",611328,7200,[]],["feats.5.meda.ffn.fc1.bias",618624,240,[]],["feats.5.meda.ffn.dwconv.depthwise_conv.weight",618944,6000,[60,1,5,5]],["feats.5.meda.ffn.dwconv.depthwise_conv.bias",625024,240,[]],["feats.5.meda.ffn.fc2.weight",625344,7200,[]],["feats.5.meda.ffn.fc2.bias",632640,120,[]],["feats.5.mid_conv.weight",632832,32400,[30,30,3,3]],["feats.5.mid_conv.bias",665344,120,[]],["feats.6.cust.pe.weight",666688,1080,[30,1,3,3]],["feats.6.cust.pe.bias",667840,120,[]],["feats.6.cust.norm1.norm.weight",668032,120,[]],["feats.6.cust.norm1.norm.bias",668224,120,[]],["feats.6.cust.attn.to_q.weight",668416,3600,[]],["feats.6.cust.attn.to_q.bias",672128,120,[]],["feats.6.cust.attn.to_k.weight",672320,3600,[]],["feats.6.cust.attn.to_k.bias",676032,120,[]],["feats.6.cust.attn.to_v.weight",676224,3600,[]],["feats.6.cust.attn.to_v.bias",679936,120,[]],["feats.6.cust.attn.proj.weight",684032,3600,[]],["feats.6.cust.attn.proj.bias",687744,120,[]],["feats.6.cust.attn.gate_proj.weight",687936,3600,[]],["feats.6.cust.attn.gate_proj.bias",691648,120,[]],["feats.6.cust.norm2.norm.weight",691840,120,[]],["feats.6.cust.norm2.norm.bias",692032,120,[]],["feats.6.cust.ffn.fc1.weight",692224,7200,[]],["feats.6.cust.ffn.fc1.bias",699520,240,[]],["feats.6.cust.ffn.dwconv.depthwise_conv.weight",699840,6000,[60,1,5,5]],["feats.6.cust.ffn.dwconv.depthwise_conv.bias",705920,240,[]],["feats.6.cust.ffn.fc2.weight",706432,7200,[]],["feats.6.cust.ffn.fc2.bias",713728,120,[]],["feats.6.meda.norm1.norm.weight",713920,120,[]],["feats.6.meda.norm1.norm.bias",714112,120,[]],["feats.6.meda.norm2.norm.weight",714304,120,[]],["feats.6.meda.norm2.norm.bias",714496,120,[]],["feats.6.meda.lth.scale",714688,120,[]],["feats.6.meda.lth.error_refiner.0.weight",714880,1080,[30,1,3,3]],["feats.6.meda.lth.error_refiner.2.weight",716032,3600,[30,30,1,1]],["feats.6.meda.lth.error_refiner.2.bias",719744,120,[]],["feats.6.meda.lth.gate_gen.0.weight",721728,1680,[7,60,1,1]],["feats.6.meda.lth.gate_gen.0.bias",723520,28,[]],["feats.6.meda.lth.gate_gen.2.weight",723648,28,[1,7,1,1]],["feats.6.meda.lth.gate_gen.2.bias",723776,4,[]],["feats.6.meda.attn.qkv.weight",723904,10800,[]],["feats.6.meda.attn.gate.weight",734784,3600,[]],["feats.6.meda.attn.gate.bias",738496,120,[]],["feats.6.meda.attn.proj.weight",738688,3600,[]],["feats.6.meda.attn.pe.weight",742400,1080,[30,1,3,3]],["feats.6.meda.attn.pe.bias",743552,120,[]],["feats.6.meda.ffn.fc1.weight",743872,7200,[]],["feats.6.meda.ffn.fc1.bias",751168,240,[]],["feats.6.meda.ffn.dwconv.depthwise_conv.weight",751488,6000,[60,1,5,5]],["feats.6.meda.ffn.dwconv.depthwise_conv.bias",757568,240,[]],["feats.6.meda.ffn.fc2.weight",757888,7200,[]],["feats.6.meda.ffn.fc2.bias",765184,120,[]],["feats.6.mid_conv.weight",765376,32400,[30,30,3,3]],["feats.6.mid_conv.bias",797888,120,[]],["feats.7.cust.pe.weight",798080,1080,[30,1,3,3]],["feats.7.cust.pe.bias",799232,120,[]],["feats.7.cust.norm1.norm.weight",799552,120,[]],["feats.7.cust.norm1.norm.bias",799744,120,[]],["feats.7.cust.attn.to_q.weight",799936,3600,[]],["feats.7.cust.attn.to_q.bias",803648,120,[]],["feats.7.cust.attn.to_k.weight",803840,3600,[]],["feats.7.cust.attn.to_k.bias",807552,120,[]],["feats.7.cust.attn.to_v.weight",807744,3600,[]],["feats.7.cust.attn.to_v.bias",811456,120,[]],["feats.7.cust.attn.proj.weight",811648,3600,[]],["feats.7.cust.attn.proj.bias",815360,120,[]],["feats.7.cust.attn.gate_proj.weight",815680,3600,[]],["feats.7.cust.attn.gate_proj.bias",819392,120,[]],["feats.7.cust.norm2.norm.weight",819584,120,[]],["feats.7.cust.norm2.norm.bias",819776,120,[]],["feats.7.cust.ffn.fc1.weight",819968,7200,[]],["feats.7.cust.ffn.fc1.bias",827264,240,[]],["feats.7.cust.ffn.dwconv.depthwise_conv.weight",827584,6000,[60,1,5,5]],["feats.7.cust.ffn.dwconv.depthwise_conv.bias",833664,240,[]],["feats.7.cust.ffn.fc2.weight",833984,7200,[]],["feats.7.cust.ffn.fc2.bias",841280,120,[]],["feats.7.meda.norm1.norm.weight",852352,120,[]],["feats.7.meda.norm1.norm.bias",852544,120,[]],["feats.7.meda.norm2.norm.weight",852736,120,[]],["feats.7.meda.norm2.norm.bias",852928,120,[]],["feats.7.meda.lth.scale",853120,120,[]],["feats.7.meda.lth.error_refiner.0.weight",853312,1080,[30,1,3,3]],["feats.7.meda.lth.error_refiner.2.weight",854464,3600,[30,30,1,1]],["feats.7.meda.lth.error_refiner.2.bias",858176,120,[]],["feats.7.meda.lth.gate_gen.0.weight",858368,1680,[7,60,1,1]],["feats.7.meda.lth.gate_gen.0.bias",860160,28,[]],["feats.7.meda.lth.gate_gen.2.weight",864000,28,[1,7,1,1]],["feats.7.meda.lth.gate_gen.2.bias",864128,4,[]],["feats.7.meda.attn.qkv.weight",864256,10800,[]],["feats.7.meda.attn.gate.weight",875136,3600,[]],["feats.7.meda.attn.gate.bias",878848,120,[]],["feats.7.meda.attn.proj.weight",879040,3600,[]],["feats.7.meda.attn.pe.weight",882752,1080,[30,1,3,3]],["feats.7.meda.attn.pe.bias",883904,120,[]],["feats.7.meda.ffn.fc1.weight",884096,7200,[]],["feats.7.meda.ffn.fc1.bias",891392,240,[]],["feats.7.meda.ffn.dwconv.depthwise_conv.weight",891904,6000,[60,1,5,5]],["feats.7.meda.ffn.dwconv.depthwise_conv.bias",897984,240,[]],["feats.7.meda.ffn.fc2.weight",898304,7200,[]],["feats.7.meda.ffn.fc2.bias",905600,120,[]],["feats.7.mid_conv.weight",905792,32400,[30,30,3,3]],["feats.7.mid_conv.bias",938304,120,[]],["upconv1.weight",938496,129600,[120,30,3,3]],["upconv1.bias",1068224,480,[]],["upconv2.weight",1068800,129600,[120,30,3,3]],["upconv2.bias",1198528,480,[]],["last_conv.weight",1202816,3240,[3,30,3,3]],["last_conv.bias",1206144,12,[]]];
let attached=null,phase='empty',origin='',active=null,percent=0;
const picker=el('pick16'),status16=el('state16'),preferences='cust-studio.small-x4.pause';
const states={
 empty:['等待进入本地超分','Waiting for local inference'],
 cache:['正在检查本机缓存…','Checking the browser cache…'],
 fetching:['正在从作者仓库下载 2.72 MB','Downloading 2.72 MB from the author'],
 checking:['正在校验模型和参数…','Verifying the model and parameters…'],
 saving:['正在保存到此浏览器…','Saving to this browser…'],
 online:['模型已就绪 · 已缓存到此浏览器','Ready · Saved in this browser'],
 cached:['模型已就绪 · 使用本机缓存','Ready · Loaded from this browser'],
 imported:['模型已就绪 · 已缓存手动导入的文件','Ready · Imported file saved in this browser'],
 memory:['模型已就绪 · 浏览器未能保存，下次需重新加载','Ready · Storage unavailable. The model will load again next time.'],
 offline:['无法下载模型。请检查网络后重试，或导入作者的 .pth 文件。','Download failed. Check your connection and retry, or import the author’s .pth file.'],
 bad:['文件校验未通过。请重新下载，或选择作者的 Small ×4 原始文件。','Verification failed. Retry or select the author’s original Small ×4 file.'],
 crypto:['无法校验模型。请使用新版 Chrome 或 Edge 打开本地文件或 HTTPS 页面。','Verification unavailable. Open the local file or HTTPS site in a recent Chrome or Edge.'],
 clearing:['正在清除模型…','Clearing the model…'],
 paused:['已停用自动加载。可以重新启用或手动导入。','Auto-load is off. Enable it again or import a file.'],
 clearFailed:['模型已卸载，未能确认缓存已清除。可重试或在浏览器中清除本站数据。','Model unloaded. Could not confirm cache removal. Retry or clear site data in your browser.']
};
function gate(){
 const en=document.documentElement.lang==='en';
 const label=phase==='ready'?origin:phase;
 status16.textContent=states[label][+en]+(phase==='fetching'?' · '+percent+'%':'');
 status16.dataset.phase=phase;
 status16.dataset.source=origin;
 el('retry25').hidden=!['bad','offline','paused','clearFailed'].includes(phase);
 el('retry25').textContent=phase==='paused'?(en?'Enable auto-load':'启用自动加载'):(en?'Retry':'重试');
 el('forget16').hidden=['empty','paused','clearing'].includes(phase);
 el('get16').disabled=phase==='clearing';
 el('runSR').disabled=!input || !attached;
}
function imageStatus(){
 if(input && !running && !download)status(attached?'准备就绪。图片仅在本机处理。':
    ['cache','checking','fetching','saving'].includes(phase)?'模型加载中，可先查看双三次插值。':'模型暂不可用，可查看双三次插值。');
}
function setPhase(next,from=''){
 phase=next;origin=from;gate();imageStatus();
}
new MutationObserver(gate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
const sha16=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
async function verifyModel(raw){
 if(!(raw instanceof ArrayBuffer)||raw.byteLength!==custCheckpoint.size||await sha16(raw)!==custCheckpoint.sha)throw Error('checkpoint');
 const stream=new Uint32Array(309213),index={};let ptr=0;
 for(const [key,start,bytes,shape] of spans){
  const part=new Uint32Array(raw,start,bytes/4);
  index[key]=[ptr,part.length];
  if(!shape.length){stream.set(part,ptr);ptr+=part.length;continue}
  const [outs,ins,h,w]=shape;
  for(let out=0;out<outs;out++)for(let k=0;k<h*w;k++)for(let c=0;c<ins;c++)stream[ptr++]=part[(out*ins+c)*h*w+k]
 }
 if(ptr!==309213||await sha16(stream.buffer)!=='f85679db4bcb4c3b86a955a770790cc003e0f07a608961a08a45b7884c7e0e9d')throw Error('layout');
 const bytes=new Uint8Array(stream.buffer);let binary='';
 for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));

 return {index,fp32:btoa(binary)};
}

// Model operations have their own cancellation token. Selecting an image while
// the model downloads must not invalidate that image's decode or crop state.
function beginModelChange(){
 active?.abort();
 active=new AbortController();
 if(attached){
   attached=null;
   if(running)stop();
   if(input)clearOutput();
 }
 return active.signal;
}
function pauseAuto(pause) {
 try{
   if(pause)localStorage.setItem(preferences,'1');
   else localStorage.removeItem(preferences);
 }catch{}
}
async function loadModel(file){
 const signal=beginModelChange();
 if(!window.crypto?.subtle){setPhase('crypto');return}
 pauseAuto(false);
 let raw,model,cacheOK=true;
 try{
   if(file){
     setPhase('checking');
     if(file.size!==custCheckpoint.size)throw Error('size');
     raw=await file.arrayBuffer();
   }else{
     setPhase('cache');
     try {raw=await custCheckpoint.store('get',null,signal)}catch{cacheOK=false}
     if(signal.aborted)return;
     if(raw!==undefined){
       try{model=await verifyModel(raw)}
       catch{
         if(signal.aborted)return;
         try{await custCheckpoint.store('delete',null,signal)}catch{cacheOK=false}
       }
       if(signal.aborted)return;
       if(model){attached=model;setPhase('ready','cached');return}
     }
     percent=0;
     setPhase('fetching');
     raw=await custCheckpoint.download(signal,n=>{
       if(!signal.aborted && (n>=percent+5 || n===100)){percent=n;gate()}
     });
   }
   if(signal.aborted)return;
   setPhase('checking');
   model=await verifyModel(raw);
   if(signal.aborted)return;
   if(cacheOK){
     setPhase('saving');
     try{await custCheckpoint.store('put',raw,signal)}catch{cacheOK=false}
   }
   if(signal.aborted)return;
   attached=model;
   setPhase('ready',!cacheOK?'memory':file?'imported':'online');
 }catch(error){
   if(signal.aborted)return;
   const failed=phase==='fetching' && error.message!=='size'?'offline':'bad';
   setPhase(failed);
   el('manage25').open=true;
 }
}
async function forgetModel(){
 const signal=beginModelChange();
 pauseAuto(true);
 setPhase('clearing');
 try{
   await custCheckpoint.store('delete',null,signal);
   if(!signal.aborted)setPhase('paused');
 }catch{if(!signal.aborted)setPhase('clearFailed')}
}
function enter(){
 if(document.documentElement.dataset.page!=='try'||phase!=='empty')return;
 try{if(localStorage.getItem(preferences)==='1'){setPhase('paused');return}}catch{}
 loadModel();
}
picker.onchange=()=>{const f=picker.files[0];picker.value='';if(f)loadModel(f)};
el('get16').onclick=()=>picker.click();
el('forget16').onclick=forgetModel;
el('retry25').onclick=()=>loadModel();
gate();
new MutationObserver(enter).observe(document.documentElement,{attributes:true,attributeFilter:['data-page']});
enter();
async function model(){return attached}

function stop(){
 ++epoch;if(worker)worker.terminate();worker=null;running=false;
 el('liveProgress').hidden=true;el('runSR').textContent='开始 ×4 超分辨率';
}
function clearOutput(){
 if(download)URL.revokeObjectURL(download);download='';
 el('saveSR').hidden=el('liveHandle').hidden=el('liveRange').hidden=el('srTag').hidden=true;
 el('saveSR').removeAttribute('href');el('liveSR').width=1;
 el('liveSplit').style.setProperty('--slide','100%');
 el('liveCaption').textContent=input?'双三次插值预览':'本地运行 · CPU';
}
function reset(){
 stop();if(source)source.close();source=null;input=null;clearOutput();
 el('cropMap').width=el('liveBC').width=1;
 el('fileName').removeAttribute('data-local-file');el('fileName').textContent='尚未选择';el('liveSplit').hidden=el('cropZone').hidden=true;
 el('liveEmpty').hidden=false;el('resetSR').disabled=el('runSR').disabled=true;
 el('inputSize').textContent=el('outSize').textContent='—';el('resizeHint').textContent='整图模式会缩小大图。想看原始像素，请选“原图局部”并在图上定位。';el('inFile').value='';
 status('选择一张图片，或试用山景样图。')
}
function draw(id,bytes,w,h){
 const c=el(id);c.width=w;c.height=h;const ctx=c.getContext('2d'),data=ctx.createImageData(w,h);
 for(let i=0,j=0;i<bytes.length;i+=3,j+=4){data.data[j]=bytes[i];data.data[j+1]=bytes[i+1];data.data[j+2]=bytes[i+2];data.data[j+3]=255}
 ctx.putImageData(data,0,0)
}
// Separable Keys bicubic (a=-0.5), clip support at edges and renormalize.
function bicubic(src,w,h){
 function weights(n){
  return Array.from({length:n*4},(_,j)=>{
   const f=(j+.5)/4-.5,row=[];let sum=0;
   for(let p=Math.max(0,Math.floor(f)-1);p<=Math.min(n-1,Math.floor(f)+2);p++){
    const x=Math.abs(p-f),v=x<1?1+x*x*(1.5*x-2.5):2+x*(-4+x*(2.5-.5*x));sum+=v;row.push([p,v])
   }
   for(let t of row)t[1]=Math.round(t[1]/sum*4194304);return row
  })
 }
 const xs=weights(w),ys=weights(h),tmp=new Uint8ClampedArray(w*h*12),out=new Uint8ClampedArray(w*h*48);
 for(let y=0;y<h;y++)for(let x=0;x<4*w;x++)for(let c=0;c<3;c++){
  let s=2097152;for(const [k,v] of xs[x])s+=src[(y*w+k)*3+c]*v;
  tmp[(y*4*w+x)*3+c]=Math.floor(s/4194304)
 }
 for(let y=0;y<h*4;y++)for(let x=0;x<12*w;x++){
  let s=2097152;for(const [k,v] of ys[y])s+=tmp[k*12*w+x]*v;
  out[y*12*w+x]=Math.floor(s/4194304)
 }return out
}
function prepare(){
 if(!source)return;
 stop();const {width:sw,height:sh}=source,scale=Math.min(1,limit/Math.max(sw,sh));
 const w=crop?Math.min(sw,limit):Math.max(1,Math.round(sw*scale)),h=crop?Math.min(sh,limit):Math.max(1,Math.round(sh*scale));
 ox=Math.min(sw-w,Math.max(0,Math.round(ox)));oy=Math.min(sh-h,Math.max(0,Math.round(oy)));
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
 ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.imageSmoothingQuality='high';
 ctx.drawImage(source,crop?ox:0,crop?oy:0,crop?w:sw,crop?h:sh,0,0,w,h);
 const rgba=ctx.getImageData(0,0,w,h).data,rgb=new Uint8Array(w*h*3);
 for(let i=0,k=0;i<rgba.length;i+=4){rgb[k++]=rgba[i];rgb[k++]=rgba[i+1];rgb[k++]=rgba[i+2]}
 input={rgb,w,h};clearOutput();
 el('cropZone').hidden=!crop;
 if(crop){
  const map=el('cropMap'),s=Math.min(640/sw,380/sh);
  map.width=Math.max(1,Math.round(sw*s));map.height=Math.max(1,Math.round(sh*s));
  const b=map.getContext('2d'),sx=map.width/sw,sy=map.height/sh;
  b.drawImage(source,0,0,map.width,map.height);b.fillStyle='#0b183599';b.fillRect(0,0,map.width,map.height);
  b.drawImage(source,ox,oy,w,h,ox*sx,oy*sy,w*sx,h*sy);
  b.strokeStyle='#ff7139';b.lineWidth=3;b.strokeRect(ox*sx,oy*sy,w*sx,h*sy);
  el('cropHint').textContent='点击、拖动或按方向键定位 · 左上角 ('+ox+', '+oy+')'
 }
 const dims=(a,b)=>a+' × '+b;
 el('resizeHint').textContent='原图 '+dims(sw,sh)+' px。'+(crop?'按原始像素截取所选区域。':scale<1?'已等比缩小整图。选“原图局部”可保留原始像素。':'直接按原始尺寸输入。')+(Math.min(w,h)<41?' 短边将镜像补齐，输出后裁回。':'');
 el('inputSize').textContent=dims(w,h);el('outSize').textContent=dims(w*4,h*4);
 draw('liveBC',bicubic(rgb,w,h),4*w,4*h);
 el('liveEmpty').hidden=true;el('liveSplit').hidden=false;el('liveSplit').style.aspectRatio=w+'/'+h;
 el('liveSplit').style.width='min(100%, '+(470*w/h)+'px)';
 el('runSR').disabled=!attached;el('resetSR').disabled=false;
 imageStatus()
}
async function loadFile(file,sample=false){
 if(!file)return;reset();let ticket=epoch;status('正在解码图片…');
 try{
  if(file.size>20*1024*1024)throw Error('文件超过 20 MB，请选较小的图片。');
  const sig=Array.from(new Uint8Array(await file.slice(0,12).arrayBuffer()),a=>a.toString(16).padStart(2,'0')).join('');
  if(!/^(ffd8ff|89504e470d0a1a0a|52494646.{8}57454250)/.test(sig))throw Error('仅支持 JPG、PNG 或 WebP 图片。');
  const im=await createImageBitmap(file,{imageOrientation:'from-image'});
  if(ticket!==epoch){im.close();return}
  if(im.width*im.height>40000000||im.width>16384||im.height>16384){im.close();throw Error('请选 4000 万像素以内、边长不超过 16384 的图片。')}
  source=im;ox=(im.width-limit)/2;oy=(im.height-limit)/2;
  el('fileName').toggleAttribute('data-local-file',!sample);el('fileName').textContent=file.name;prepare()
 }catch(e){if(ticket===epoch){reset();status(e.message&&/^[文件仅请]/.test(e.message)?e.message:'图片无法解码，请换一张试试。')}}
}
function workerMain(){
 self.onmessage=e=>{
  try{
   const {model,rgb,w,h}=e.data;
   const data=runCUST(model,rgb,w,h,n=>self.postMessage({n}));
   self.postMessage({data},[data.buffer])
  }catch(e){self.postMessage({error:true})}
 }
}
async function infer(){
 if(!attached)return;
 if(!input)return;
 if(running){stop();status('推理已取消，可重新开始。');return}
 clearOutput();running=true;const ticket=++epoch,start=performance.now(),{rgb,w,h}=input;
 const progress=el('liveProgress');progress.hidden=false;progress.value=0;
 status('读取 Small ×4 权重…');el('runSR').textContent='取消推理';
 const error=()=>{if(ticket!==epoch)return;stop();status('推理失败。请完整解压网页，使用新版 Chrome 或 Edge 重试。')};
 try{
  const weights=await model();if(ticket!==epoch)return;
  const url=URL.createObjectURL(new Blob([runCUST.toString(),'\n(',workerMain.toString(),')()'],{type:'application/javascript'}));
  try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  worker.onerror=error;
  worker.onmessage=ev=>{
   if(ticket!==epoch)return;
   if(ev.data.error)return error();
   const {data,n}=ev.data;
   if(n){progress.value=n;status(n<8?'网络块 '+(n+1)+' / 8':'正在重建高分辨率图像…');return}
   if(!data||data.length!==w*h*48)return error();
   const elapsed=((performance.now()-start)/1000).toFixed(2);
   draw('liveSR',data,w*4,h*4);worker.terminate();worker=null;
   el('liveSR').toBlob(blob=>{
    if(ticket!==epoch)return;if(!blob)return error();
    stop();download=URL.createObjectURL(blob);el('saveSR').href=download;el('saveSR').download='cust-x4-'+(4*w)+'x'+(4*h)+'.png';
    el('saveSR').hidden=el('liveRange').hidden=el('srTag').hidden=el('liveHandle').hidden=false;
    el('liveRange').value='50';el('liveSplit').style.setProperty('--slide','50%');
    el('liveCaption').textContent='拖动分界线查看差异';
    status('已完成 · CPU 用时 '+elapsed+' 秒 · '+4*w+' × '+4*h+' px')
   },'image/png');
  };
  status('网络块 1 / 8');worker.postMessage({model:weights,rgb,w,h})
 }catch(e){error()}
}
const pick=el('inFile'),zone=el('dropZone');
zone.onclick=()=>pick.click();pick.onchange=()=>loadFile(pick.files[0]);
zone.ondragover=e=>{e.preventDefault();zone.classList.add('over')};
zone.ondragleave=()=>zone.classList.remove('over');
zone.ondrop=e=>{e.preventDefault();zone.classList.remove('over');loadFile(e.dataTransfer.files[0])};
el('useExample').onclick=()=>loadFile(new File([Uint8Array.from(atob(samplePNG),s=>s.charCodeAt(0))],'提顿山日出.png',{type:'image/png'}),true);
el('resetSR').onclick=reset;el('runSR').onclick=infer;
el('liveRange').oninput=e=>el('liveSplit').style.setProperty('--slide',e.target.value+'%');
bind('fitMode',n=>{crop=!!n;pressed('fitMode',n);prepare()});
bind('limit',n=>{let next=n?128:80;ox+=(limit-next)/2;oy+=(limit-next)/2;limit=next;pressed('limit',n);prepare()});
const canvas=el('cropMap'),area=el('cropPreview');
function place(e){
 if(!source||!input)return;
 const r=canvas.getBoundingClientRect();
 ox=(e.clientX-r.left)*source.width/r.width-input.w/2;oy=(e.clientY-r.top)*source.height/r.height-input.h/2;prepare()
}
let raf=0;
area.onpointerdown=e=>{if(e.button===0){area.setPointerCapture(e.pointerId);place(e)}};
area.onpointermove=e=>{if(area.hasPointerCapture(e.pointerId)){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(area.hasPointerCapture(e.pointerId))place(e)})}};
area.onpointerup=e=>{if(area.hasPointerCapture(e.pointerId)){cancelAnimationFrame(raf);place(e)}};
area.onkeydown=e=>{const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(d){e.preventDefault();ox+=d[0];oy+=d[1];prepare()}};
})();
