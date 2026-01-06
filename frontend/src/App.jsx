import { useState } from "react";
import "./App.css";
import axios from "axios";

function App() {
  const [user, setUser] = useState(null);

  const handlefetch = async () => {
    try {
      const res = await axios.get("http://localhost:8000/api/aabhu");
      console.log(res.data);
      setUser(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <>
      <button onClick={handlefetch}>Fetch</button>

      {user && (
        <div>
          <h3>User Details</h3>
          <p>Name: {user.name}</p>
          <p>Phone: {user.phone}</p>
        </div>
      )}
    </>
  );
}

export default App;
