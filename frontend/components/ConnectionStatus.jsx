'use client';
import {useState} from 'react';
import {Activity, RefreshCw} from 'lucide-react';
import {api} from '../lib/api';

const copy = {
  ru: {button:'Проверить работу сервиса', checking:'Проверяем соединение…',ok:'Сервис доступен. Вход и тесты должны работать.', fail:'Не удалось связаться с сервисом. Попробуй ещё раз или напиши в Telegram.'},
  uz: {button:'Xizmatni tekshirish',checking:'Ulanish tekshirilmoqda…',ok:'Xizmat ishlayapti. Kirish va testlar ochiq bo‘lishi kerak.',fail:'Xizmatga ulanib bo‘lmadi. Qayta urinib ko‘ring yoki Telegram orqali yozing.'},
  en: {button:'Check service availability',checking:'Checking connection…',ok:'The service is available. Sign-in and quizzes should work.',fail:'Cannot reach the service. Try again or contact us on Telegram.'},
};

export default function ConnectionStatus({locale='ru'}) {
  const [state,setState] = useState('idle');
  const strings = copy[locale] || copy.ru;
  async function check(){
    setState('checking');
    try {
      const response = await api('/health');
      setState(response?.ok ? 'ok' : 'fail');
    } catch {setState('fail');}
  }
  return <div className="service-check">
    <button type="button" className="button button-outline button-sm" onClick={check} disabled={state==='checking'}>
      {state==='checking' ? <RefreshCw size={16} className="service-check-spin"/> : <Activity size={16}/>}
      {state==='checking' ? strings.checking : strings.button}
    </button>
    {(state==='ok'||state==='fail')&&<p role="status" className={`service-check-message ${state==='ok'?'service-check-ok':'service-check-fail'}`}>
      {state==='ok'?strings.ok:strings.fail}
    </p>}
  </div>;
}
