import type {FigurePoint} from './types';

// Per-asset measurements on the final 1024x1536 images, expressed on the
// shared 350x500 fitted canvas. Tuple: waist, torso x/y, bag x/y, bag edge.
const calibration:Record<string,[number,number,number,number,number,number]>={
 'sunny-country-female':[216,152,143,237,145,255],
 'sunny-country-male':[229,151,145,241,148,262],
 'hot-open-trail-female':[241,151,145,239,144,255],
 'hot-open-trail-male':[242,151,146,241,148,262],
 'mild-cloudy-female':[218,152,144,239,144,255],
 'mild-cloudy-male':[229,151,145,242,146,262],
 'cool-windy-female':[222,151,144,238,145,255],
 'cool-windy-male':[231,151,146,246,146,266],
 'light-rain-female':[234,151,147,241,147,260],
 'light-rain-male':[239,151,147,251,148,272],
 'cool-camp-female':[227,150,145,254,144,276],
 'cool-camp-male':[240,150,148,261,145,283]
};
function figure([waist,tx,ty,bx,by,edge]:[number,number,number,number,number,number]):FigurePoint[]{
 const point=(id:string,x:number,y:number,lx:number,ly:number,label:string,regions:string[]):FigurePoint=>({id,x,y,lx,ly,label,regions});
 return [
  point('head',183,18,283,12,'头部',['136,24 148,6 178,1 201,12 211,30 198,35 191,29 158,30 149,42 136,48 131,40']),
  point('face',185,44,283,72,'面部',['149,32 191,29 202,42 196,60 179,70 157,63 145,48']),
  point('torso',tx,ty,35,128,'上身',[`139,74 159,86 179,72 207,77 221,99 227,139 233,179 230,225 222,240 202,238 204,218 204,${waist} 125,${waist} 116,242 95,237 108,193 111,144 118,109`]),
  point('hands',104,264,30,276,'手部',['95,237 116,242 119,263 114,281 105,289 91,280 84,264','202,238 222,240 229,260 225,279 210,289 196,281 191,264']),
  point('legs',195,360,288,354,'腿部',[`128,${waist} 199,${waist} 186,285 166,306 129,283`,'119,280 165,295 146,365 143,410 137,445 103,443 104,409 108,368 111,337','165,295 196,290 210,291 215,337 219,375 214,414 211,453 178,453 179,417 175,373']),
  point('feet',123,474,35,456,'足部',['103,443 137,445 139,465 133,483 107,490 82,486 80,474 93,458','178,453 211,453 212,476 204,495 181,499 167,491 169,475']),
  point('back',bx,by,288,180,'背负',[`235,102 ${edge},103 ${edge+2},150 ${edge-3},195 235,202 235,165`])
 ];
}
export const presetFigures:Record<string,FigurePoint[]>=Object.fromEntries(Object.entries(calibration).map(([id,measurements])=>[id,figure(measurements)]));
