const A={
 ru:{
  name:'Как тебя зовут?',role:'Я',nameErr:'Введи имя, минимум 2 символа',emailErr:'Проверь email, похоже в нём ошибка',
  taken:'Этот email уже зарегистрирован.',signInInstead:'Войти',didYouMean:'Возможно, ты имел в виду',useIt:'Исправить',
  pwLength:'Минимум 8 символов',pwMix:'Буква и цифра',pwErrLength:'Пароль должен быть не короче 8 символов',pwErrMix:'Добавь в пароль и букву, и цифру',pwErrCommon:'Этот пароль слишком простой, придумай другой',
  strength:['','Слабый','Средний','Хороший','Надёжный'],pwHint:'Придумай пароль',
  agreePrefix:'Я принимаю',agreeAnd:'и',agreeErr:'Нужно принять условия, чтобы продолжить',
  inviteErr:'Введи код приглашения',inviteWrong:'Код приглашения не подходит',
  show:'Показать пароль',hide:'Скрыть пароль',creating:'Создаём аккаунт…',
  haveAccount:'Уже есть аккаунт?'
 },
 uz:{
  name:'Ismingiz nima?',role:'Men',nameErr:'Ismni kiriting, kamida 2 ta belgi',emailErr:'Emailni tekshiring, xato bor shekilli',
  taken:'Bu email allaqachon ro‘yxatdan o‘tgan.',signInInstead:'Kirish',didYouMean:'Balki siz buni nazarda tutgandirsiz',useIt:'To‘g‘rilash',
  pwLength:'Kamida 8 ta belgi',pwMix:'Harf va raqam',pwErrLength:'Parol kamida 8 ta belgidan iborat bo‘lsin',pwErrMix:'Parolga harf ham, raqam ham qo‘shing',pwErrCommon:'Bu parol juda oddiy, boshqasini tanlang',
  strength:['','Kuchsiz','O‘rtacha','Yaxshi','Ishonchli'],pwHint:'Parol o‘ylab toping',
  agreePrefix:'Men qabul qilaman:',agreeAnd:'va',agreeErr:'Davom etish uchun shartlarni qabul qiling',
  inviteErr:'Taklif kodini kiriting',inviteWrong:'Taklif kodi noto‘g‘ri',
  show:'Parolni ko‘rsatish',hide:'Parolni yashirish',creating:'Hisob yaratilmoqda…',
  haveAccount:'Hisobingiz bormi?'
 },
 en:{
  name:'What should we call you?',role:'I am a',nameErr:'Enter your name, at least 2 characters',emailErr:'Check your email, it looks like it has a typo',
  taken:'This email is already registered.',signInInstead:'Sign in',didYouMean:'Did you mean',useIt:'Fix it',
  pwLength:'At least 8 characters',pwMix:'A letter and a number',pwErrLength:'Password must be at least 8 characters',pwErrMix:'Add both a letter and a number',pwErrCommon:'That password is too common, pick another',
  strength:['','Weak','Fair','Good','Strong'],pwHint:'Create a password',
  agreePrefix:'I accept the',agreeAnd:'and',agreeErr:'Please accept the terms to continue',
  inviteErr:'Enter your invitation code',inviteWrong:'That invitation code is not valid',
  show:'Show password',hide:'Hide password',creating:'Creating your account…',
  haveAccount:'Already have an account?'
 }
};

const C={
 ru:{
  verifyTitle:'Подтверди email',verifyDesc:e=>`Мы отправили 6-значный код на ${e}. Введи его ниже.`,verifyKicker:'Почти готово',
  codeLabel:'Код из письма',verifyBtn:'Подтвердить',checking:'Проверяем…',
  resendIn:s=>`Отправить код ещё раз через ${s} с`,resend:'Отправить код ещё раз',resent:'Новый код отправлен',
  changeEmail:'Изменить email',spam:'Письма нет? Проверь папку «Спам». Иногда оно идёт до минуты.',mailFailed:'Не удалось отправить письмо. Нажми «Отправить код ещё раз».',
  e_invalid:'Неверный код. Проверь цифры и попробуй снова',e_expired:'Код устарел. Запроси новый',e_locked:'Слишком много неверных попыток. Запроси новый код',e_generic:'Что-то пошло не так, попробуй ещё раз',
  forgotKicker:'Восстановление',forgotTitle:'Забыл пароль?',forgotDesc:'Укажи email, и мы пришлём код для сброса пароля.',sendCode:'Отправить код',sending:'Отправляем…',
  resetTitle:'Придумай новый пароль',resetDesc:e=>`Введи код из письма, отправленного на ${e}, и новый пароль. Если такой аккаунт есть, письмо уже в пути.`,
  newPassword:'Новый пароль',savePassword:'Сохранить пароль',saving:'Сохраняем…',backToLogin:'Вернуться ко входу',
  resetDone:'Пароль изменён. Войди с новым паролем.',codeIncomplete:'Введи все 6 цифр кода',signedOutNote:'После смены пароля ты выйдешь на всех устройствах.'
 },
 uz:{
  verifyTitle:'Emailni tasdiqlang',verifyDesc:e=>`${e} manziliga 6 xonali kod yubordik. Uni quyiga kiriting.`,verifyKicker:'Deyarli tayyor',
  codeLabel:'Xatdagi kod',verifyBtn:'Tasdiqlash',checking:'Tekshirilmoqda…',
  resendIn:s=>`Kodni qayta yuborish: ${s} soniyadan keyin`,resend:'Kodni qayta yuborish',resent:'Yangi kod yuborildi',
  changeEmail:'Emailni o‘zgartirish',spam:'Xat kelmadimi? «Spam» papkasini tekshiring. Ba’zan bir daqiqagacha kechikadi.',mailFailed:'Xatni yuborib bo‘lmadi. «Kodni qayta yuborish» tugmasini bosing.',
  e_invalid:'Kod noto‘g‘ri. Raqamlarni tekshirib, qayta urinib ko‘ring',e_expired:'Kod eskirgan. Yangisini so‘rang',e_locked:'Juda ko‘p noto‘g‘ri urinish. Yangi kod so‘rang',e_generic:'Xatolik yuz berdi, qayta urinib ko‘ring',
  forgotKicker:'Tiklash',forgotTitle:'Parolni unutdingizmi?',forgotDesc:'Emailingizni kiriting, parolni tiklash uchun kod yuboramiz.',sendCode:'Kod yuborish',sending:'Yuborilmoqda…',
  resetTitle:'Yangi parol o‘ylab toping',resetDesc:e=>`${e} manziliga yuborilgan kodni va yangi parolni kiriting. Agar shunday hisob bo‘lsa, xat yo‘lda.`,
  newPassword:'Yangi parol',savePassword:'Parolni saqlash',saving:'Saqlanmoqda…',backToLogin:'Kirishga qaytish',
  resetDone:'Parol o‘zgartirildi. Yangi parol bilan kiring.',codeIncomplete:'Kodning 6 ta raqamini kiriting',signedOutNote:'Parol o‘zgargach, barcha qurilmalardan chiqarilasiz.'
 },
 en:{
  verifyTitle:'Confirm your email',verifyDesc:e=>`We sent a 6-digit code to ${e}. Enter it below.`,verifyKicker:'Almost there',
  codeLabel:'Code from the email',verifyBtn:'Confirm',checking:'Checking…',
  resendIn:s=>`Send the code again in ${s}s`,resend:'Send the code again',resent:'A new code was sent',
  changeEmail:'Change email',spam:'No email? Check your spam folder. It can take up to a minute.',mailFailed:'We could not send the email. Press “Send the code again”.',
  e_invalid:'That code is not right. Check the digits and try again',e_expired:'That code has expired. Request a new one',e_locked:'Too many wrong attempts. Request a new code',e_generic:'Something went wrong, please try again',
  forgotKicker:'Recovery',forgotTitle:'Forgot your password?',forgotDesc:'Enter your email and we will send you a code to reset it.',sendCode:'Send code',sending:'Sending…',
  resetTitle:'Choose a new password',resetDesc:e=>`Enter the code we sent to ${e} and your new password. If that account exists, the email is on its way.`,
  newPassword:'New password',savePassword:'Save password',saving:'Saving…',backToLogin:'Back to sign in',
  resetDone:'Password changed. Sign in with your new password.',codeIncomplete:'Enter all 6 digits of the code',signedOutNote:'After changing it you will be signed out on every device.'
 }
};
export const authCopy=locale=>A[locale]||A.ru;
export const codeCopy=locale=>C[locale]||C.ru;
// Server error text -> localized message for the code screens.
export function codeErrorText(message,locale){
  const c=codeCopy(locale);
  if(message==='Invalid code')return c.e_invalid;
  if(message==='Code expired')return c.e_expired;
  if(message==='Too many attempts'||message==='Too many attempts. Try later.')return c.e_locked;
  return c.e_generic;
}
