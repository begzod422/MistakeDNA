'use client';
import {useEffect, useRef, useState} from 'react';
import {Check, ChevronDown, Globe2} from 'lucide-react';

const choices = [
  {value: 'ru', code: 'RU', name: 'Русский'},
  {value: 'uz', code: 'UZ', name: 'O‘zbekcha'},
  {value: 'en', code: 'EN', name: 'English'},
];
const descriptions = {ru:'Язык интерфейса', uz:'Interfeys tili', en:'Interface language'};

export default function LanguageSwitcher({value='ru',onChange,compact=false}) {
  const [open,setOpen] = useState(false);
  const wrapper = useRef(null);
  const selected = choices.find(item => item.value===value) || choices[0];

  useEffect(() => {
    if(!open) return;
    const closeOutside = event => {if(!wrapper.current?.contains(event.target)) setOpen(false)};
    const closeEscape = event => {if(event.key==='Escape') setOpen(false)};
    document.addEventListener('pointerdown',closeOutside);
    document.addEventListener('keydown',closeEscape);
    return () => {
      document.removeEventListener('pointerdown',closeOutside);
      document.removeEventListener('keydown',closeEscape);
    };
  },[open]);

  return <div ref={wrapper} className={`locale-picker ${compact?'locale-picker--compact':''}`}>
    <button type="button" className="locale-picker-trigger" aria-label={descriptions[value]||descriptions.ru}
      aria-haspopup="true" aria-expanded={open} onClick={()=>setOpen(s=>!s)}>
      <Globe2 size={16} aria-hidden="true"/><span>{selected.code}</span>
      <ChevronDown size={15} className={open?'locale-picker-chevron open':'locale-picker-chevron'} aria-hidden="true"/>
    </button>
    {open&&<div className="locale-picker-menu" role="group" aria-label={descriptions[value]||descriptions.ru}>
      {choices.map(choice=><button type="button" key={choice.value}
        onClick={()=>{onChange(choice.value);setOpen(false)}}
        className={`locale-picker-option ${value===choice.value?'active':''}`}
        aria-current={value===choice.value?'true':undefined}>
        <span className="locale-code">{choice.code}</span><span className="locale-name">{choice.name}</span>
        {value===choice.value&&<Check size={15} aria-hidden="true"/>}
      </button>)}
    </div>}
  </div>;
}
