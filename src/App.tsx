import { Navigate, Outlet, Route, Routes } from 'react-router-dom';

import { AppLayout } from '@/app/AppLayout';
import { GuestOnlyRoute } from '@/app/GuestOnlyRoute';
import { CreatedRoomsPage } from '@/pages/CreatedRoomsPage';
import { CreateRoomPage } from '@/pages/CreateRoomPage';
import { RoomPage } from '@/pages/RoomPage';
import { FindIdPage } from '@/pages/FindIdPage';
import { FindIdResultPage } from '@/pages/FindIdResultPage';
import { FindPasswordPage } from '@/pages/FindPasswordPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { MyPage } from '@/pages/MyPage';
import { PopularPage } from '@/pages/PopularPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { SignupPage } from '@/pages/SignupPage';
import { ViewingListPage } from '@/pages/ViewingListPage';

import { useAuthStore } from '@/stores/useAuthStore';

const MyPageRoute = () => {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  return isLoggedIn ? <Outlet /> : <Navigate to="/login" replace />;
};

const App = () => {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="popular" element={<PopularPage />} />
        <Route path="mypage" element={<MyPageRoute />}>
          <Route index element={<MyPage />} />
          <Route path="viewing-list" element={<ViewingListPage />} />
          <Route path="created-rooms" element={<CreatedRoomsPage />} />
        </Route>
        <Route path="rooms/new" element={<CreateRoomPage />} />
        <Route path="/rooms/:roomId" element={<RoomPage />} />
        <Route element={<GuestOnlyRoute />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="signup" element={<SignupPage />} />
          <Route path="find-id" element={<FindIdPage />} />
          <Route path="find-id/result" element={<FindIdResultPage />} />
          <Route path="find-password" element={<FindPasswordPage />} />
          <Route path="find-password/reset" element={<ResetPasswordPage />} />
        </Route>
      </Route>
    </Routes>
  );
};

export default App;
