import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {graphColors,graphLegend,graphInk} from '../lib/theme.ts';
const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8');
const color=(name:string)=>{const result=css.match(new RegExp('--'+name+':(#[a-f0-9]{6})','i'));assert.ok(result,'missing token '+name);return result[1]};
function luminance(hex:string){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((a,c,i)=>a+c*[.2126,.7152,.0722][i],0)}
function contrast(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
test('white-first theme uses light native controls and white background',()=>{assert.match(css,/color-scheme:light/);assert.equal(color('bg').toUpperCase(),'#FFFFFF')});
test('ordinary text, muted text and green text meet WCAG AA on light surfaces',()=>{for(const ink of ['text','text-strong','muted','accent-ink'])for(const surface of ['bg','panel','panel-strong','accent-soft'])assert.ok(contrast(color(ink),color(surface))>=4.5,ink+' on '+surface)});
test('primary buttons and graphite sidebar text meet WCAG AA',()=>{assert.ok(contrast(color('black'),color('accent'))>=4.5);assert.ok(contrast(color('on-dark'),color('graphite'))>=4.5)});
test('graph node colors and legend are synchronized and distinguishable on white',()=>{assert.deepEqual(graphLegend.map(x=>x[1]),Object.values(graphColors));for(const c of Object.values(graphColors))assert.ok(contrast(c,'#FFFFFF')>=3,c);assert.ok(contrast(graphInk.label,'#FFFFFF')>=4.5)});
test('focus and input outline are distinguishable on light surfaces',()=>{assert.ok(contrast(color('focus'),color('bg'))>=3);assert.ok(contrast(color('control-border'),color('bg'))>=3)});
