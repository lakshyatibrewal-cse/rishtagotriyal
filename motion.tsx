export const views=[0,0,1,2,3,4,4]
export const motion={p:0,goal:0,auto:false,paused:false,wake:()=>{},written:-1}
export const unit=1200
export function sync(){
 const y=Math.round(motion.p*unit)
 motion.written=y
 window.scrollTo(0,y)
}
