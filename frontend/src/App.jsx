import React, { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import axios from 'axios'
import SignUp from './pages/SignUp'
import SignIn from './pages/SignIn'
import ForgotPassword from './pages/ForgotPassword'
import useGetCurrentUser from './assets/hooks/useGetCurrentUser'
import { useDispatch, useSelector } from 'react-redux';
import Home from './pages/Home'
import useGetCity from './assets/hooks/useGetCity'
import useGetMyShop from './assets/hooks/useGetMyShop'
import CreateEditShop from './pages/CreateEditShop'
import AddItem from './pages/AddItem'
import EditItem from './pages/EditItem'
import useGetShopByCity from './assets/hooks/useGetShopByCity'
import useGetItemsByCity from './assets/hooks/useGetItemsByCity'
import CartPage from './pages/CartPage'
import CheckOut from './pages/CheckOut'
import OrderPlaced from './pages/OrderPlaced'
import MyOrders from './pages/MyOrders'
import useGetMyOrders from './assets/hooks/useGetMyOrders'
import useUpdateLocation from './assets/hooks/useUpdateLocation'
import TrackOrderPage from './pages/TrackOrderPage'
import Shop from './pages/Shop'
import ProtectedRoute from './components/ProtectedRoute'
import { io } from 'socket.io-client'
import { SocketContext } from './context/SocketContext'


export const serverUrl = (import.meta.env.VITE_SERVER_URL || "https://quickbite-backend-tiqz.onrender.com").replace(/\/$/, "");

const App = () => {
  const { userData } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const [socket, setSocket] = useState(null)

  useGetCurrentUser()
  useUpdateLocation()
  useGetMyShop()
  useGetCity()
  useGetShopByCity()
  useGetItemsByCity()
  useGetMyOrders()

  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && error.response.status === 401) {
          const url = error.config?.url || '';
          const isInitialAuthCheck = url.includes('/api/user/current');
          if (!isInitialAuthCheck) {
            const currentPath = window.location.pathname + window.location.search;
            if (!window.location.pathname.startsWith('/signin') && !window.location.pathname.startsWith('/signup')) {
              window.location.href = `/signin?redirect=${encodeURIComponent(currentPath)}`;
            }
          }
        }
        return Promise.reject(error);
      }
    );
    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, []);

  useEffect(() => {
    const socketInstance = io(serverUrl, {
      withCredentials: true,
      transports: ['polling', 'websocket'],
    })
    setSocket(socketInstance)
    socketInstance.on('connect', () => {
      if (userData) {
        socketInstance.emit('identity', { userId: userData._id })
      }
    })
    return () => {
      socketInstance.disconnect()
    }
  }, [userData?._id])

  return (
    <SocketContext.Provider value={socket}>
      <Routes>
        <Route path='/signup' element={!userData ? <SignUp /> : <Navigate to={"/"} />} />
        <Route path='/signin' element={!userData ? <SignIn /> : <Navigate to={"/"} />} />
        <Route path='/forgot-password' element={!userData ? <ForgotPassword /> : <Navigate to={"/"} />} />
        <Route path="/" element={<Home />} />
        <Route path='/shop/:shopId' element={<Shop />} />

        <Route path='/create-edit-shop' element={<ProtectedRoute><CreateEditShop /></ProtectedRoute>} />
        <Route path='/add-item' element={<ProtectedRoute><AddItem /></ProtectedRoute>} />
        <Route path='/edit-item/:itemId' element={<ProtectedRoute><EditItem /></ProtectedRoute>} />
        <Route path='/cart' element={<ProtectedRoute><CartPage /></ProtectedRoute>} />
        <Route path='/checkout' element={<ProtectedRoute><CheckOut /></ProtectedRoute>} />
        <Route path='/order-placed' element={<ProtectedRoute><OrderPlaced /></ProtectedRoute>} />
        <Route path='/my-orders' element={<ProtectedRoute><MyOrders /></ProtectedRoute>} />
        <Route path='/track-order/:orderId' element={<ProtectedRoute><TrackOrderPage /></ProtectedRoute>} />
      </Routes>
    </SocketContext.Provider>
  )
}

export default App
