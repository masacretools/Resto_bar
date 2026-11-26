const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;

export interface FirmaCloudinary {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

/** Acepta una URL completa o un public_id de Cloudinary. */
export function urlDeImagen(valor?: string | null): string | null {
  if (!valor) return null;
  if (valor.startsWith('http://') || valor.startsWith('https://')) return valor;
  if (!CLOUD_NAME) return null;
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/w_600,c_fill,q_auto,f_auto/${valor}`;
}

export async function subirImagen(
  archivo: File,
  firma: FirmaCloudinary,
): Promise<{ secure_url: string; public_id: string }> {
  const datos = new FormData();
  datos.append('file', archivo);
  datos.append('api_key', firma.apiKey);
  datos.append('timestamp', String(firma.timestamp));
  datos.append('folder', firma.folder);
  datos.append('signature', firma.signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${firma.cloudName}/image/upload`,
    { method: 'POST', body: datos },
  );
  const data = (await res.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!res.ok || !data.secure_url || !data.public_id) {
    throw new Error(data.error?.message ?? 'No se pudo subir la imagen a Cloudinary');
  }

  return { secure_url: data.secure_url, public_id: data.public_id };
}
