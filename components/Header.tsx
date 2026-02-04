
import React from 'react';
import { ShieldCheck } from './Icons';

const Header: React.FC = () => {
  return (
    <header className="w-full bg-gray-800/50 backdrop-blur-sm shadow-lg p-4 border-b border-gray-700">
      <div className="max-w-7xl mx-auto flex items-center justify-center">
        <ShieldCheck className="w-8 h-8 text-cyan-400 mr-3" />
        <h1 className="text-2xl font-bold text-gray-100 tracking-wider">
          Browser Forensics Timeline Generator
        </h1>
      </div>
    </header>
  );
};

export default Header;
