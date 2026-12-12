import {asyncRoute} from '../utils/http.js';
import {store} from '../storage.js';
import {canAccessConversation} from '../v17-tools.js';
import {bad} from '../utils/http.js';

// Private conversations: only the student and the owner of their CURRENT class can access them.
export const chatAccess = asyncRoute(async(req,res,next)=>{
 const klass=await store.byId('classes',req.params.classId);
 const student=await store.byId('users',req.params.studentId);
 const teacher=klass?await store.byId('users',klass.teacherId):null;
 if(!canAccessConversation(klass,teacher,student,req.user))return bad(res,404,'Conversation unavailable');
 req.chatRoom={klass,student,teacher};next();
});
