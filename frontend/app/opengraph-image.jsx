// Next.js generates a 1200x630 preview image for Telegram and other messengers.
import {ImageResponse} from 'next/og';
export const size={width:1200,height:630};
export const contentType='image/png';
export default function OG(){
 return new ImageResponse(<div style={{width:'100%',height:'100%',display:'flex',position:'relative',background:'linear-gradient(125deg,#090e25,#242364 60%,#34217f)',color:'#fff',fontFamily:'sans-serif',padding:70,flexDirection:'column',justifyContent:'center'}}>
  <div style={{display:'flex',alignItems:'center',fontSize:34,fontWeight:700,color:'#c3bcff',letterSpacing:1,marginBottom:38}}>✦ MISTAKEDNA</div>
  <div style={{display:'flex',fontSize:78,fontWeight:800,maxWidth:1010,lineHeight:1.1,letterSpacing:-2}}>Твои ошибки — путь к знаниям</div>
  <div style={{display:'flex',fontSize:27,color:'#cbcff2',marginTop:36}}>Персональные тесты · Карта знаний · Прогресс</div>
  <div style={{display:'flex',position:'absolute',right:55,top:90,width:190,height:190,borderRadius:150,border:'18px solid #9186ff',opacity:.28}}/>
 </div>,{...size});
}
