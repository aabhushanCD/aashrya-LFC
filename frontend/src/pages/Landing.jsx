import React from "react";
import Header from "../components/landing/Header";
import Hero from "../components/landing/Hero";
import Filter from "./careseeker/components/Filter";

const Landing = () => {
  return (
    <div className="min-h-screen">
      <Header />
      <Hero />
    </div>
  );
};

export default Landing;
