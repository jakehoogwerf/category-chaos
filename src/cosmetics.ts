export type Slot='skin'|'accessory'|'move'|'effect';
export type Look=Record<Slot,string>;
export type Cosmetic={id:string;slot:Slot;name:string;price:number;symbol:string;desc:string};
export const defaultLook:Look={skin:'original',accessory:'none',move:'signature',effect:'none'};
export const catalog:Cosmetic[]=[
{id:'original',slot:'skin',name:'Original',price:0,symbol:'●',desc:'The classic colour.'},
{id:'bubblegum',slot:'skin',name:'Bubblegum',price:75,symbol:'◉',desc:'Candy-bright colours.'},
{id:'ice',slot:'skin',name:'Ice Pop',price:100,symbol:'❄',desc:'A frosty blue finish.'},
{id:'gold',slot:'skin',name:'Golden Hour',price:220,symbol:'☀',desc:'A warm golden finish.'},
{id:'none',slot:'accessory',name:'No accessory',price:0,symbol:'—',desc:'Just your critter.'},
{id:'crown',slot:'accessory',name:'Party Crown',price:90,symbol:'♛',desc:'Royalty of the dance floor.'},
{id:'shades',slot:'accessory',name:'Cool Shades',price:100,symbol:'▰',desc:'Too cool for school.'},
{id:'bow',slot:'accessory',name:'Fancy Bow',price:65,symbol:'⋈',desc:'A little extra flair.'},
{id:'signature',slot:'move',name:'Signature Dance',price:0,symbol:'♪',desc:'Your critter’s own moves.'},
{id:'spin',slot:'move',name:'Spin Cycle',price:100,symbol:'↻',desc:'An extra spin in the routine.'},
{id:'stomp',slot:'move',name:'Big Stomp',price:120,symbol:'↟',desc:'A dramatic jumping flourish.'},
{id:'disco',slot:'move',name:'Disco Fever',price:150,symbol:'✧',desc:'More arm moves and disco sway.'},
{id:'none',slot:'effect',name:'No effect',price:0,symbol:'—',desc:'Keep it simple.'},
{id:'stars',slot:'effect',name:'Star Shower',price:100,symbol:'✦',desc:'A shower of twinkling stars.'},
{id:'hearts',slot:'effect',name:'Heart Party',price:85,symbol:'♥',desc:'Floating little hearts.'},
{id:'confetti',slot:'effect',name:'Confetti Pop',price:175,symbol:'✹',desc:'Colourful party confetti.'}
];
export const slots:Slot[]=['skin','accessory','move','effect'];
export const cosmeticKey=(slot:Slot,id:string)=>slot+':'+id;
export const skinFilter:Record<string,string>={original:'none',bubblegum:'grayscale(.88) sepia(.8) saturate(2.4) hue-rotate(275deg)',ice:'grayscale(.85) sepia(.75) saturate(1.65) hue-rotate(145deg)',gold:'grayscale(.7) sepia(.85) saturate(2.1)'};
