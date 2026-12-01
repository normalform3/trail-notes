export interface Subtype {id:string;name:string;aliases:string[];suitable:string;advantages:string;limitations:string;selection:string;source:string;published:boolean}
export interface TypeChoice {id:string;name:string}
export type TypeChoices=Record<string,TypeChoice>;
export type Availability='owned'|'missing';
export type GearAvailability=Record<string,Availability>;
export interface Article {id:string;name:string;body:string;system:string;intro:string;usage:string;types:string;selection:string;pairing:string;mistakes:string;source:string;updated:string;published:boolean;subtypes?:Subtype[];compareWith?:string[];components?:{name:string;detail:string}[]}
export interface Trip {days:number;stay:string;low:number|null;high:number|null;scene:string;surface:string;wind:string;rain:string;sun:string;effort:string;comfort:string;cook:boolean}
export interface Item {id:string;name:string;body:string;system:string;groups:string[];priority:string;reasons:string[]}
export interface Result {status:string;message:string;version:string;trip:Trip;items:Item[]}
export interface TripGearContext {trip:Trip;item:Item}
export interface Catalog {version:string;minTemp:number;maxTemp:number;articles:Article[];rules:unknown[]}

export type ModelGender='female'|'male';
export interface FigurePoint {id:string;x:number;y:number;lx:number;ly:number;label:string;regions:string[]}
export interface FigureAsset {src:string;alt:string;points:FigurePoint[]}
export type PresetGroupName='行进穿搭'|'休息加穿'|'备用衣物'|'携带物资';
export interface PresetEntry {gear:string;style:string;reason:string;priority:'基础建议'|'条件携带'|'可选'}
export interface PresetGroup {name:PresetGroupName;description:string;entries:PresetEntry[]}
export interface OutfitPreset {id:string;title:string;summary:string;weather:string;sceneLabel:string;focus:string;trip:Trip;groups:PresetGroup[];models:Record<ModelGender,FigureAsset>;sources:{title:string;url:string}[];updated:string}
