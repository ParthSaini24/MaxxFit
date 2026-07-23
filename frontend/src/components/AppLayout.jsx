import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Utensils,
  Dumbbell,
  TrendingUp,
  User,
  LogOut,
  Menu,
  X,
  Flame,
  Droplet,
  Moon,
  Sun,
  Bell,
  Sparkles,
  BarChart3,
  Award,
  Brain,
  Lock
} from 'lucide-react';
import api from '../services/api';
import VoiceAssistant from './VoiceAssistant';
import { useTheme } from '../context/ThemeContext';

const AppLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  const fetchNotifications = async () => {
    try {
      const localHour = new Date().getHours();
      const res = await api.get(`/notifications?hour=${localHour}`);
      if (res.data.success) {
        setNotifications(res.data.notifications || []);
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user]);

  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    if (user) {
      const linkedProviders = user.linkedAuthProviders || [];
      const isGoogleOnly = linkedProviders.length === 1 && linkedProviders[0] === 'google';
      const isDismissed = localStorage.getItem(`maxxfit_dismissed_pwd_prompt_${user._id}`) === 'true';

      if (isGoogleOnly && !user.hasPassword && !isDismissed) {
        setShowPrompt(true);
      }
    }
  }, [user]);

  const handleMaybeLater = () => {
    if (user) {
      localStorage.setItem(`maxxfit_dismissed_pwd_prompt_${user._id}`, 'true');
    }
    setShowPrompt(false);
  };

  const handleSetPasswordNav = () => {
    setShowPrompt(false);
    navigate('/profile');
  };

  const handleMarkAsRead = async (id) => {
    try {
      const res = await api.put(`/notifications/${id}/read`);
      if (res.data.success) {
        setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      }
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const res = await api.put('/notifications/read-all');
      if (res.data.success) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      }
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Challenges', path: '/challenges', icon: Award },
    { name: 'Calorie Counter', path: '/calculator', icon: Flame },
    { name: 'Meal Plan', path: '/meal-plan', icon: Utensils },
    { name: 'Workout Plan', path: '/workout-plan', icon: Dumbbell },
    { name: 'Water Intake', path: '/water', icon: Droplet },
    { name: 'Sleep Tracker', path: '/sleep', icon: Moon },
    { name: 'Progress Tracker', path: '/progress', icon: TrendingUp },
    { name: 'AI Coach', path: '/coach', icon: Sparkles },
    { name: 'Fitness Twin', path: '/twin', icon: Brain },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  return (
    <div className="min-h-screen bg-navy text-snow flex flex-col md:flex-row relative">
      {/* Sidebar - Desktop */}
      <motion.aside
        animate={{ width: isExpanded ? 240 : 80 }}
        transition={{ type: 'spring', stiffness: 220, damping: 26 }}
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
        onClick={() => setIsExpanded(prev => !prev)}
        className="hidden md:flex flex-col bg-navy-light/35 border-r border-gold/10 shrink-0 sticky top-0 h-screen p-4 justify-between z-20 backdrop-blur-md overflow-hidden select-none cursor-pointer"
      >
        <div className="flex flex-col flex-1 min-h-0 space-y-6">
          {/* Logo */}
          <div className={`flex items-center gap-3 shrink-0 ${!isExpanded ? 'justify-center' : ''}`} onClick={(e) => e.stopPropagation()}>
            <div className="p-2 bg-gold/10 text-gold rounded-xl border border-gold/25 shrink-0">
              <Dumbbell className="h-6 w-6" />
            </div>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="whitespace-nowrap"
              >
                <h1 className="text-lg font-black text-snow tracking-wide">
                  Maxx<span className="text-gold">Fit</span>
                </h1>
                <p className="text-[9px] text-snow-dim tracking-wider font-semibold uppercase -mt-0.5">
                  Train Smarter
                </p>
              </motion.div>
            )}
          </div>

          {/* Nav Links - independently scrollable middle */}
          <nav className="flex-1 overflow-y-auto pr-1 space-y-1 scrollbar-thin scrollbar-thumb-gold/10 scrollbar-track-transparent">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={(e) => {
                  e.stopPropagation();
                  setMobileMenuOpen(false);
                }}
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all group relative
                  ${isActive
                    ? 'text-navy shadow-lg font-bold'
                    : 'text-snow-dim hover:text-snow hover:bg-navy-light/50 border border-transparent hover:border-gold/5'
                  }
                  ${!isExpanded ? 'justify-center px-0' : ''}
                `}
                title={!isExpanded ? item.name : ''}
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.div
                        layoutId="active-nav-pill"
                        className="absolute inset-0 bg-gold rounded-xl -z-10 shadow-lg shadow-gold/10"
                        transition={{ type: "spring", stiffness: 350, damping: 28 }}
                      />
                    )}
                    <item.icon className="h-5 w-5 shrink-0" />
                    {isExpanded && (
                      <motion.span
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="whitespace-nowrap text-xs"
                      >
                        {item.name}
                      </motion.span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* User Card & Logout */}
        <div className="space-y-4 pt-4 border-t border-gold/10 shrink-0" onClick={(e) => e.stopPropagation()}>
          <div className={`flex items-center gap-3 overflow-hidden ${!isExpanded ? 'justify-center' : ''}`}>
            <div className="h-10 w-10 rounded-full bg-gold/15 border border-gold/20 flex items-center justify-center text-gold font-bold text-sm shrink-0">
              {getInitials(user?.profile?.name || user?.email)}
            </div>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="overflow-hidden whitespace-nowrap"
              >
                <h4 className="text-xs font-bold text-snow truncate">{user?.profile?.name || 'Athlete'}</h4>
                <p className="text-[10px] text-snow-dim truncate">{user?.email}</p>
              </motion.div>
            )}
          </div>
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 border border-transparent hover:border-red-200 dark:hover:border-red-500/10 transition-all ${!isExpanded ? 'justify-center px-0' : ''
              }`}
            title={!isExpanded ? 'Logout' : ''}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {isExpanded && <span className="text-xs">Logout</span>}
          </button>
        </div>
      </motion.aside>

      <div className="flex-1 flex flex-col min-w-0 md:h-screen md:overflow-hidden">
        {/* Top Header - Shared on Desktop and Mobile */}
        <header className="flex items-center justify-between px-6 py-4 bg-navy-light/35 border-b border-gold/10 sticky top-0 z-20 backdrop-blur-md shrink-0">
          {/* Mobile Logo */}
          <div className="flex md:hidden items-center gap-2">
            <div className="p-1.5 bg-gold/10 text-gold rounded-lg">
              <Dumbbell className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-black tracking-wide">
              Maxx<span className="text-gold">Fit</span>
            </h1>
          </div>

          {/* Desktop Spacer */}
          <div className="hidden md:block"></div>

          {/* Actions: Notification Bell + Mobile Menu Toggle */}
          <div className="flex items-center gap-4">
            <VoiceAssistant />
            {/* Theme Toggle Button */}
            <motion.button
              whileTap={{ rotate: 180, scale: 0.85 }}
              onClick={toggleTheme}
              className="p-2 text-snow hover:text-gold transition-colors bg-navy-light/35 rounded-xl border border-gold/10 hover:border-gold/20 cursor-pointer"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </motion.button>
            {/* Bell Icon & Dropdown panel */}
            <div className="relative">
              <motion.button
                onClick={() => {
                  setShowNotifDropdown(!showNotifDropdown);
                  if (!showNotifDropdown) {
                    fetchNotifications();
                  }
                }}
                animate={unreadCount > 0 ? {
                  rotate: [0, -10, 10, -10, 10, -5, 5, 0],
                } : {}}
                transition={{
                  repeat: Infinity,
                  repeatType: "mirror",
                  duration: 2.5,
                  ease: "easeInOut",
                  repeatDelay: 2
                }}
                className="relative p-2 text-snow hover:text-gold transition-colors bg-navy-light/35 rounded-xl border border-gold/10 hover:border-gold/20"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[9px] font-black rounded-full h-4 w-4 flex items-center justify-center animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </motion.button>

              <AnimatePresence>
                {showNotifDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setShowNotifDropdown(false)}
                    />

                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-3 w-80 max-h-96 overflow-y-auto bg-navy-card border border-gold/20 rounded-2xl shadow-2xl z-40 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-gold/10 pb-2.5">
                        <span className="text-xs font-bold text-snow">Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllAsRead}
                            className="text-[10px] text-gold hover:text-gold-hover font-semibold transition-colors"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>

                      <div className="space-y-2 overflow-y-auto max-h-64 divide-y divide-gold/5">
                        {notifications.length === 0 ? (
                          <p className="text-[10px] text-snow-dim italic text-center py-6">
                            No notifications yet. You're all caught up!
                          </p>
                        ) : (
                          notifications.map((notif) => (
                            <div
                              key={notif._id}
                              className={`pt-2.5 first:pt-0 flex items-start justify-between gap-3 group ${!notif.read ? 'text-snow' : 'text-snow-dim'}`}
                            >
                              <div className="space-y-0.5">
                                <p className={`text-[10px] leading-relaxed ${!notif.read ? 'font-bold' : 'font-medium'}`}>
                                  {notif.message}
                                </p>
                                <span className="text-[8px] text-snow-dim block">
                                  {new Date(notif.timestamp).toLocaleTimeString('en-US', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                    hour12: true
                                  })}
                                </span>
                              </div>
                              {!notif.read && (
                                <button
                                  onClick={() => handleMarkAsRead(notif._id)}
                                  className="text-[8px] bg-gold/15 text-gold hover:bg-gold hover:text-navy font-bold px-1.5 py-0.5 rounded transition-all shrink-0 self-center"
                                >
                                  Read
                                </button>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(prev => !prev)}
              className="md:hidden p-2 text-snow hover:text-gold transition-colors"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </header>

        {/* Mobile Drawer Navigation */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
              className="md:hidden fixed inset-x-0 top-[60px] bg-navy/95 border-b border-gold/15 shadow-2xl p-6 space-y-6 z-30 backdrop-blur-lg"
            >
              <nav className="space-y-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) => `
                      flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all
                      ${isActive
                        ? 'bg-gold text-navy shadow-lg shadow-gold/10'
                        : 'text-snow-dim hover:text-snow hover:bg-navy-light/50'
                      }
                    `}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    <span>{item.name}</span>
                  </NavLink>
                ))}
              </nav>
              <div className="pt-6 border-t border-gold/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-gold/15 flex items-center justify-center text-gold font-bold text-sm">
                    {getInitials(user?.profile?.name || user?.email)}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-snow">{user?.profile?.name || 'Athlete'}</h4>
                    <p className="text-xs text-snow-dim">{user?.email}</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2.5 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main content body */}
        <main className="flex-1 p-6 md:p-10 relative overflow-y-auto">
          {/* Glowing visual gradients */}
          <div className="absolute top-10 right-10 w-80 h-80 bg-gold/5 rounded-full blur-[100px] pointer-events-none" />
          <div className="relative z-10 max-w-7xl mx-auto w-full">
            {children}
          </div>
        </main>
      </div>

      {/* Post-signup/login password prompt modal */}
      <AnimatePresence>
        {showPrompt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-panel w-full max-w-md rounded-2xl border border-gold/20 p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gold/10 text-gold rounded-xl border border-gold/25">
                  <Lock className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-snow">Enable Email Login</h3>
              </div>

              <p className="text-sm text-snow-dim leading-relaxed">
                You signed in with Google. Set a password to also sign in using your email and password whenever you want.
              </p>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleMaybeLater}
                  className="flex-1 px-4 py-2.5 bg-navy-light/40 hover:bg-navy-light/60 border border-gold/10 hover:border-gold/30 rounded-lg text-xs font-bold uppercase tracking-wider text-snow-dim hover:text-snow transition-all cursor-pointer text-center"
                >
                  Maybe Later
                </button>
                <button
                  onClick={handleSetPasswordNav}
                  className="flex-1 px-4 py-2.5 bg-gold hover:bg-gold-hover text-navy rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer text-center"
                >
                  Set Password
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AppLayout;
