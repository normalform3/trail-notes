export interface Article {id:string;name:string;body:string;system:string;intro:string;usage:string;types:string;selection:string;pairing:string;mistakes:string;source:string;updated:string;published:boolean}
export interface Trip {days:number;stay:string;low:number|null;high:number|null;scene:string;surface:string;wind:string;rain:string;sun:string;effort:string;comfort:string;cook:boolean}
export interface Item {id:string;name:string;body:string;system:string;groups:string[];priority:string;reasons:string[]}
export interface Result {status:string;message:string;version:string;trip:Trip;items:Item[]}
export interface Catalog {version:string;minTemp:number;maxTemp:number;articles:Article[];rules:unknown[]}
