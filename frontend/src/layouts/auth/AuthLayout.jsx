import { Outlet } from "react-router";
import Card from "../../components/Card";

const AuthLayout = () => {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <Card>
        <div className="flex flex-col items-center justify-center p-8">
          <Outlet />
        </div>
      </Card>
    </div>
  );
};

export default AuthLayout;
