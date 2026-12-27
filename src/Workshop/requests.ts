import type {Pose,Wire} from './geometry'
import type {Intent} from '../Online/protocol'
// Strip derived length, height and stock information. The server recomputes these.
export const placeRequest=(id:string,{x,z,yaw,support}:Pose):Intent=>({kind:'place',id,pose:{x,z,yaw,support}})
export const wireRequest=({id,port,pc,via}:Wire):Intent=>({kind:'plug',wire:{id,port,pc,via:structuredClone(via)}})

