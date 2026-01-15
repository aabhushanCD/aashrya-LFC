const Card = ({ className = "", children }) => {
  return (
    <div
      className={`bg-white 
        border border-slate-100 
        rounded-4xl 
        shadow-lg ${className}`}
    >
      {children}
    </div>
  );
};

export default Card;
