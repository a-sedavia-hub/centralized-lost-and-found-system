import { Link } from "react-router-dom";
import bg from "../assets/HomePage.jpg";

export default function Home() {
  return (
    <div
      className="flex min-h-screen flex-col bg-green-700 bg-cover bg-center"
        style={{
         backgroundImage: `linear-gradient(rgba(255,255,255,0.25), rgba(255,255,255,0.25)), url(${bg})`,
        }}
    >
      {/* Main content */}
      <main className="flex-1 px-6 pt-10 pb-6 sm:px-12">
        <div className="max-w-md">
          <h1 className="mb-4 text-3xl font-bold text-gray-900">
            CvSU Bacoor Lost &amp; Found Portal
          </h1>

          <section className="min-h-[260px] rounded-[28px] border border-gray-800 bg-white/60 p-5 backdrop-blur-sm">
            <h2 className="mb-2 text-lg font-bold text-gray-900">
              Simple introduction
            </h2>
            <p className="text-sm leading-relaxed text-gray-900">
              Welcome to the Lost &amp; Found Portal of Cavite State University
              – Bacoor City Campus. Report a lost item, post a found item, and
              help return belongings to their owners — all in one place.
            </p>
          </section>

          <div className="mt-16 flex gap-4">
            <Link
              to="/register"
              className="rounded-md border-2 border-gray-500 bg-white/60 px-4 py-2 text-xl font-semibold text-gray-900 transition hover:bg-white"
            >
              Sign up
            </Link>
            <Link
              to="/login"
              className="rounded-md border-2 border-gray-500 bg-white/60 px-4 py-2 text-xl font-semibold text-gray-900 transition hover:bg-white"
            >
              Log in
            </Link>
          </div>
        </div>
      </main>

      {/* Bottom band */}
      <footer className="border-t-[14px] border-green-800 bg-white/70 py-5 text-center">
        <span className="text-4xl font-black tracking-wide sm:text-6xl">
          <span className="text-green-600">BACOOR</span>{" "}
          <span className="text-green-800">CAMPUS</span>
        </span>
      </footer>
    </div>
  );
}
