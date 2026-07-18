import React from "react";
import { Link } from "react-router-dom";

export const NotFound: React.FC = () => {
  return (
    <div className="bg-[#F5F5F7] dark:bg-[#060813] min-h-[75vh] flex flex-col items-center justify-center text-[#1D1D1F] dark:text-white py-12 text-center p-4 relative overflow-hidden">
      
      {/* Background Blobs */}
      <div className="absolute top-[-10%] left-[-5%] w-[400px] h-[400px] bg-sky-100/30 dark:bg-sky-950/15 rounded-full blur-[110px] pointer-events-none animate-blob-1" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] bg-purple-100/30 dark:bg-purple-950/15 rounded-full blur-[110px] pointer-events-none animate-blob-2" />

      <h1 className="text-7xl font-extrabold bg-gradient-to-r from-primary-500 to-accent-500 bg-clip-text text-transparent relative z-10">
        404
      </h1>
      <h3 className="text-xl font-bold mt-4 font-sans text-[#1D1D1F] dark:text-white relative z-10">Page Not Found</h3>
      <p className="text-xs text-[#1D1D1F]/40 dark:text-white/40 mt-2 max-w-xs leading-relaxed font-medium relative z-10">
        The link you followed may be broken or the page has been moved.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-xs px-6 py-3 transition-all shadow-md cursor-pointer relative z-10"
      >
        Go Back Home
      </Link>
    </div>
  );
};
export default NotFound;
