import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { firebaseService } from "@/integrations/firebase/client";
import { MapPin, Loader2 } from "lucide-react";

interface VetLocation { id:string; name:string; address:string|null; phone:string|null; latitude:number|null; longitude:number|null; is_emergency:boolean; rating:number|null; }
interface MapboxMapProps { vetLocations?: VetLocation[]; className?: string; }

function popupElement(vet: VetLocation): HTMLElement {
  const root=document.createElement("div"); root.className="p-2";
  const strong=document.createElement("strong"); strong.textContent=vet.name; root.appendChild(strong);
  if(vet.is_emergency){ const badge=document.createElement("span"); badge.className="text-red-500 text-xs ml-1"; badge.textContent="24/7"; root.appendChild(badge); }
  if(vet.address){ const address=document.createElement("div"); address.className="text-sm text-gray-600"; address.textContent=vet.address; root.appendChild(address); }
  if(vet.phone){ const br=document.createElement("br"); root.appendChild(br); const link=document.createElement("a"); link.className="text-blue-500 text-sm"; link.href=`tel:${encodeURIComponent(vet.phone)}`; link.textContent=vet.phone; root.appendChild(link); }
  return root;
}

export function MapboxMap({ vetLocations=[], className="" }: MapboxMapProps) {
  const mapContainer=useRef<HTMLDivElement>(null); const map=useRef<mapboxgl.Map|null>(null);
  const [loading,setLoading]=useState(true); const [error,setError]=useState<string|null>(null); const [userLocation,setUserLocation]=useState<[number,number]|null>(null);
  useEffect(()=>{ const init=async()=>{ if(!mapContainer.current)return; try{ const {data,error:fetchError}=await firebaseService.functions.invoke("get-mapbox-token"); if(fetchError||!data?.token){setError("Could not load map. Please check your Mapbox configuration.");setLoading(false);return;} mapboxgl.accessToken=data.token; if(navigator.geolocation){navigator.geolocation.getCurrentPosition(p=>setUserLocation([p.coords.longitude,p.coords.latitude]),()=>setError("Location permission was denied. Choose a location in your browser to view the map."));} else setError("Geolocation is not available in this browser."); }catch(e){console.error(e);setError("Failed to initialize map");setLoading(false);}}; init(); },[]);
  useEffect(()=>{ if(!mapContainer.current||!userLocation||map.current)return; try{ map.current=new mapboxgl.Map({container:mapContainer.current,style:"mapbox://styles/mapbox/light-v11",center:userLocation,zoom:12}); map.current.addControl(new mapboxgl.NavigationControl(),"top-right"); map.current.addControl(new mapboxgl.GeolocateControl({positionOptions:{enableHighAccuracy:true},trackUserLocation:true,showUserHeading:true}),"top-right");
    new mapboxgl.Marker({color:"#3b82f6"}).setLngLat(userLocation).setPopup(new mapboxgl.Popup().setText("Your Location")).addTo(map.current);
    vetLocations.forEach(vet=>{if(vet.latitude!=null&&vet.longitude!=null)new mapboxgl.Marker({color:vet.is_emergency?"#ef4444":"#22c55e"}).setLngLat([vet.longitude,vet.latitude]).setPopup(new mapboxgl.Popup().setDOMContent(popupElement(vet))).addTo(map.current!);});
    map.current.on("load",()=>setLoading(false));
  }catch(e){console.error(e);setError("Failed to create map");setLoading(false);} return()=>{map.current?.remove();map.current=null;}; },[userLocation,vetLocations]);
  if(error)return <div className={`relative h-48 bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center rounded-lg ${className}`}><div className="text-center p-4"><MapPin className="mx-auto mb-2 text-muted-foreground" size={32}/><p className="text-sm text-muted-foreground">{error}</p></div></div>;
  return <div className={`relative rounded-lg overflow-hidden ${className}`}>{loading&&<div className="absolute inset-0 bg-muted flex items-center justify-center z-10"><Loader2 className="animate-spin text-primary" size={32}/></div>}<div ref={mapContainer} className="w-full h-full min-h-[200px]"/></div>;
}
