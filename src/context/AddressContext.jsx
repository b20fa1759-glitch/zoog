import { createContext, useContext, useEffect, useState } from "react";

const AddressContext = createContext(null);
const STORAGE_KEY = "zoog-address";

function readStored() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

// Хэрэглэгчийн сонгосон хүргэлтийн байршил ([lat, lng]).
// "Хүргэлтийн хаяг" газрын зураг дээр сонгоод, сагсанд автоматаар ашиглагдана.
export function AddressProvider({ children }) {
  const [address, setAddress] = useState(readStored);

  useEffect(() => {
    try {
      if (address) localStorage.setItem(STORAGE_KEY, JSON.stringify(address));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage боломжгүй бол үл тооно */
    }
  }, [address]);

  return <AddressContext.Provider value={{ address, setAddress }}>{children}</AddressContext.Provider>;
}

export function useAddress() {
  return useContext(AddressContext);
}

// Хоёр цэгийн хоорондох зай (км) — Haversine томьёо
export function distanceKm([lat1, lng1], [lat2, lng2]) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
