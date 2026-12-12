'use client';
import {useEffect,useRef} from 'react';
import {nextCodeValue,normalizeCode} from '../lib/auth-helpers';

// Six boxes for the emailed code: auto-advance, backspace, arrow keys and pasting the whole code.
export default function CodeInput({value,onChange,onComplete,disabled=false,invalid=false,label,focusKey=0}){
 const refs=useRef([]);
 // Latest value, readable synchronously: focusing the next box happens before React re-renders.
 const latest=useRef(value);latest.current=value;
 const focus=i=>{const el=refs.current[Math.max(0,Math.min(5,i))];el?.focus();el?.select?.()};
 useEffect(()=>{focus(0)},[focusKey]);
 const apply=(next,focusAt)=>{latest.current=next;onChange(next);if(next.length===6)onComplete?.(next);else focus(focusAt)};
 return <div className="code-boxes" role="group" aria-label={label}>
  {Array.from({length:6},(_,i)=><input key={i} ref={el=>refs.current[i]=el} className={invalid?'invalid':undefined}
   inputMode="numeric" pattern="[0-9]*" autoComplete={i===0?'one-time-code':'off'} maxLength={6} disabled={disabled}
   aria-label={`${label} ${i+1}`} aria-invalid={invalid?'true':undefined} value={value[i]||''}
   onFocus={e=>{if(i>latest.current.length)focus(latest.current.length);else e.target.select()}}
   onChange={e=>{const raw=normalizeCode(e.target.value);apply(nextCodeValue(value,i,e.target.value),i+Math.max(raw.length,0)||i-1)}}
   onKeyDown={e=>{
    if(e.key==='Backspace'&&!value[i]&&i>0){e.preventDefault();latest.current=value.slice(0,i-1);onChange(latest.current);focus(i-1)}
    else if(e.key==='ArrowLeft'){e.preventDefault();focus(i-1)}
    else if(e.key==='ArrowRight'){e.preventDefault();focus(i+1)}
   }}
   onPaste={e=>{e.preventDefault();const pasted=normalizeCode(e.clipboardData.getData('text'));if(pasted)apply(pasted,pasted.length)}}/>)}
 </div>;
}
