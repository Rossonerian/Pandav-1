import { notFound } from "next/navigation";
import { GalleryClient } from "./GalleryClient";

export default function DevGalleryPage() {
  if (process.env.NEXT_PUBLIC_APP_ENV === "production") {
    notFound();
  }
  return <GalleryClient />;
}
