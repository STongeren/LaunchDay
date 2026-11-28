export default function CampaignBrandingImage({ src, style }: { src: string; style: string }) {
  const logo = style === "logo";
  return (
    <div className={logo ? "flex h-20 w-28 items-center rounded-lg border border-line bg-white p-2" : "aspect-[3/1] overflow-hidden rounded-lg border border-line bg-white"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className={logo ? "h-full w-full object-contain" : "h-full w-full object-cover"} />
    </div>
  );
}
