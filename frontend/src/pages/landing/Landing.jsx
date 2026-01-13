import React from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Filter from "../careseeker/components/Filter";

const Landing = () => {
  return (
    <div className="min-h-screen">
      <Header />
      <Hero />
    </div>
  );
};

export default Landing;
