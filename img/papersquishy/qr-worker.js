/* 사진을 읽는 동안 공방은 멈추지 않아요. */
importScripts('../../vendor/papersquishy-jsqr.js');
self.onmessage=e=>{try{const {pixels,width,height}=e.data;if(!Number.isInteger(width)||!Number.isInteger(height)||width<21||height<21||width>1600||height>1600||!(pixels instanceof Uint8ClampedArray)||pixels.length!==width*height*4)throw Error();const r=jsQR(pixels,width,height,{inversionAttempts:'dontInvert'});self.postMessage(r&&r.data.length<=1800?r.data:null);}catch{self.postMessage(null);}};
