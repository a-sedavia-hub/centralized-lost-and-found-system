export default function BrandMark({
  name = "DREI",
  logoSrc = "/drei-icon.png",
  showLogo = "true",
  className = "",
  imgClassName = "h-8 w-8 object-contain",
  textClassName = "font-semibold tracking-tight",
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {showLogo && (
        <img src={logoSrc} alt={`${name} logo`} className={imgClassName} />
      )}
      <span className={textClassName}>{name}</span>
    </span>
  );
}
