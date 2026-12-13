'use client';
import {Ban,LogOut} from 'lucide-react';
import {banMessage} from '../lib/admin-copy';
import {TELEGRAM_BOT_URL} from '../lib/support';

// Shown instead of the app when the account is banned. The text follows the chosen language.
export default function BannedScreen({ban,locale='ru',onLogout}){
  const text=banMessage(ban,locale);
  return <div className="boot-screen banned-screen" role="alert">
    <div className="banned-card">
      <span className="banned-icon"><Ban size={30}/></span>
      <h1>{text.title}</h1>
      {text.lines.map(line=><p key={line}>{line}</p>)}
      <div className="banned-actions">
        <a className="button button-outline" href={TELEGRAM_BOT_URL} target="_blank" rel="noopener noreferrer">{{ru:'Написать в поддержку',uz:'Yordamga yozish',en:'Contact support'}[locale]||'Contact support'}</a>
        <button className="button button-primary" onClick={onLogout}><LogOut size={16}/> {text.logout}</button>
      </div>
    </div>
  </div>;
}
