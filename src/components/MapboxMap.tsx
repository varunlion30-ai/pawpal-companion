import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { supabase } from "@/integrations/supabase/client";
import { MapPin, Loader2 } from "lucide-react";

interface VetLocation {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  is_emergency: boolean;
  rating: number | null;
}

interface MapboxMapProps {
  vetLocations?: VetLocation[];
  className?: string;
}

export function MapboxMap({ vetLocations = [], className = "" }: MapboxMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const token = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [fetchedPlaces, setFetchedPlaces] = useState<VetLocation[]>([]);

  // Fetch nearby vets from Mapbox and persist them for the signed-in user
  const fetchAndStoreNearby = async (center: [number, number]) => {
    if (!token.current) return;
    try {
      const url =
        `https://api.mapbox.com/geocoding/v5/mapbox.places/veterinary.json` +
        `?proximity=${center[0]},${center[1]}&limit=10&types=poi&access_token=${token.current}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const json = await res.json();
      const features: any[] = json.features || [];

      const places: VetLocation[] = features.map((f) => ({
        id: f.id as string,
        name: f.text as string,
        address: (f.properties?.address || f.place_name) ?? null,
        phone: f.properties?.tel ?? null,
        latitude: f.center?.[1] ?? null,
        longitude: f.center?.[0] ?? null,
        is_emergency: /emergency|24/i.test(f.place_name || ""),
        rating: null,
      }));
      setFetchedPlaces(places);

      const { data: auth } = await supabase.auth.getUser();
      const userId = auth.user?.id;
      if (!userId || places.length === 0) return;

      const rows = features.map((f, i) => ({
        user_id: userId,
        source: "mapbox",
        external_id: f.id,
        name: places[i].name,
        category: f.properties?.category ?? null,
        address: places[i].address,
        phone: places[i].phone,
        latitude: places[i].latitude,
        longitude: places[i].longitude,
        is_emergency: places[i].is_emergency,
        raw: f,
        fetched_at: new Date().toISOString(),
      }));

      await (supabase.from("nearby_places" as any) as any).upsert(rows, {
        onConflict: "user_id,source,external_id",
      });
    } catch (err) {
      console.error("Nearby places fetch/store error:", err);
    }
  };


  useEffect(() => {
    const initMap = async () => {
      if (!mapContainer.current) return;

      try {
        // Fetch token from edge function
        const { data, error: fetchError } = await supabase.functions.invoke("get-mapbox-token");
        
        if (fetchError || !data?.token) {
          setError("Could not load map. Please check your Mapbox configuration.");
          setLoading(false);
          return;
        }

        mapboxgl.accessToken = data.token;
        token.current = data.token;


        // Try to get user location
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              setUserLocation([position.coords.longitude, position.coords.latitude]);
            },
            () => {
              // Default to SF if location denied
              setUserLocation([-122.4194, 37.7749]);
            }
          );
        } else {
          setUserLocation([-122.4194, 37.7749]);
        }
      } catch (err) {
        console.error("Map init error:", err);
        setError("Failed to initialize map");
        setLoading(false);
      }
    };

    initMap();
  }, []);

  useEffect(() => {
    if (!mapContainer.current || !userLocation || map.current) return;

    try {
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: "mapbox://styles/mapbox/light-v11",
        center: userLocation,
        zoom: 12,
      });

      map.current.addControl(new mapboxgl.NavigationControl(), "top-right");
      map.current.addControl(
        new mapboxgl.GeolocateControl({
          positionOptions: { enableHighAccuracy: true },
          trackUserLocation: true,
          showUserHeading: true,
        }),
        "top-right"
      );

      // Add user location marker
      new mapboxgl.Marker({ color: "#3b82f6" })
        .setLngLat(userLocation)
        .setPopup(new mapboxgl.Popup().setHTML("<strong>Your Location</strong>"))
        .addTo(map.current);

      // Add vet location markers
      [...vetLocations, ...fetchedPlaces].forEach((vet) => {
        if (vet.latitude && vet.longitude) {
          const color = vet.is_emergency ? "#ef4444" : "#22c55e";
          new mapboxgl.Marker({ color })
            .setLngLat([vet.longitude, vet.latitude])
            .setPopup(
              new mapboxgl.Popup().setHTML(`
                <div class="p-2">
                  <strong>${vet.name}</strong>
                  ${vet.is_emergency ? '<span class="text-red-500 text-xs ml-1">24/7</span>' : ""}
                  <br/>
                  <span class="text-sm text-gray-600">${vet.address || ""}</span>
                  ${vet.phone ? `<br/><a href="tel:${vet.phone}" class="text-blue-500 text-sm">${vet.phone}</a>` : ""}
                </div>
              `)
            )
            .addTo(map.current!);
        }
      });

      map.current.on("load", () => {
        setLoading(false);
        fetchAndStoreNearby(userLocation);
      });
    } catch (err) {
      console.error("Map creation error:", err);
      setError("Failed to create map");
      setLoading(false);
    }

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [userLocation, vetLocations, fetchedPlaces]);


  if (error) {
    return (
      <div className={`relative h-48 bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center rounded-lg ${className}`}>
        <div className="text-center p-4">
          <MapPin className="mx-auto mb-2 text-muted-foreground" size={32} />
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative rounded-lg overflow-hidden ${className}`}>
      {loading && (
        <div className="absolute inset-0 bg-muted flex items-center justify-center z-10">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      )}
      <div ref={mapContainer} className="w-full h-full min-h-[200px]" />
    </div>
  );
}
