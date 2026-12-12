import Workspace from '../../../components/Workspace';
const titles={dashboard:'Обзор',practice:'Практика',dna:'Моя DNA',plan:'План обучения',teacher:'Кабинет преподавателя',premium:'Premium Zone',billing:'Тарифы и подписка',admin:'Admin Control Center',settings:'Настройки'};
export async function generateMetadata({params}){const {section}=await params;const title=titles[section]||'Личный кабинет';return {title:`${title} — MistakeDNA`,description:`${title}: учебный кабинет MistakeDNA с заданиями, прогрессом и результатами.`};}
export default async function Page({params}){const {section}=await params;return <Workspace section={section}/>}
