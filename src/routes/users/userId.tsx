import { useParams } from "react-router-dom";

export default function UserDetail() {
  const { userId } = useParams();
  return <div>Details for user: <strong>{userId}</strong></div>;
}
