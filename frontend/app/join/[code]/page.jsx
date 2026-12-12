import JoinInvitation from '../../../components/JoinInvitation';
export const metadata={title:'Приглашение в группу — MistakeDNA',description:'Присоединитесь к группе своего преподавателя на MistakeDNA.'};
export default async function Page({params}){const {code}=await params;const clean=String(code||'').toUpperCase();return <JoinInvitation code={/^[A-Z0-9]{6,16}$/.test(clean)?clean:null}/>}
