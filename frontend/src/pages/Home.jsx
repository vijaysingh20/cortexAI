import { useState } from 'react';
import { auth, googleProvider } from '../../utils/firebase';
import { signInWithPopup } from 'firebase/auth';
import api from '../../utils/axios';
import { FcGoogle } from "react-icons/fc";
import { useSelector, useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import ChatArea from '../components/ChatArea';
import Sidebar from '../components/SideBar';
import Artifact from '../components/Artifact';

function Home() {

    const { userData } = useSelector((state) => state.user);
    const dispatch = useDispatch();

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [loggingIn, setLoggingIn] = useState(false);
    const [loginError, setLoginError] = useState(null);

    const handleLogin = async (token) => {
        const { data } = await api.post("/api/auth/login", { token });
        dispatch(setUserData(data?.user || null));
    }

    const googleLogin = async () => {
        setLoggingIn(true);
        setLoginError(null);
        try {
            const result = await signInWithPopup(auth, googleProvider);
            const token = await result.user.getIdToken();
            await handleLogin(token);
        } catch (error) {
            console.error("Login failed:", error);
            setLoginError(
                error?.response?.data?.message || error?.message || "Login failed"
            );
        } finally {
            setLoggingIn(false);
        }
    }

    return (
        <div className="h-screen flex bg-[#0d0f14] text-white overflow-hidden">
            <Sidebar
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                collapsed={collapsed}
                onToggleCollapse={() => setCollapsed((value) => !value)}
            />
            <ChatArea onOpenSidebar={() => setSidebarOpen(true)} />
            <Artifact />

            {!userData && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className='w-[340px] bg-[#13151c] border border-white/[0.08] rounded-2xl p-7 flex flex-col gap-5'>
                        <div className='flex flex-col gap-1'>
                            <h2 className='text-[17px] font-semibold text-slate-100 tracking-tight'>Welcome to CortexAI</h2>
                            <p className='text-[13px] text-slate-500'>Please sign in to continue using app</p>
                        </div>

                        {loginError && (
                            <p className='text-[12.5px] text-red-400 leading-relaxed'>{loginError}</p>
                        )}

                        <button
                            onClick={googleLogin}
                            disabled={loggingIn}
                            className='w-full flex items-center justify-center gap-3 py-[11px] rounded-xl text-sm font-medium text-white bg-linear-to-br
                            from-indigo-500 to-violet-700 hover:from-indigo-400 hover:to-violet-600 active:from-indigo-600 active:to-violet-800 border border-indigo-500/30
                            shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all duration-150 cursor-pointer
                            disabled:opacity-60 disabled:cursor-not-allowed'>
                            <FcGoogle size={15} />
                            {loggingIn ? "Signing in…" : "Continue with Google"}
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Home
