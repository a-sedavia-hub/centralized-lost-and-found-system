const CAMPUS_BG_STYLE = {
  backgroundImage: "url('/bacoor-bg-75.png')",
  backgroundPosition: "center 35%",
};

export default function CampusBackground({ 
    washClass = "", 
    photoOpacityClass = "opacity-70", 
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className={`h-full w-full bg-cover bg-no-repeat ${photoOpacityClass}`}
        style={CAMPUS_BG_STYLE}
      />
      {washClass && <div className={`absolute inset-0 ${washClass}`} />}
    </div>
  );
}