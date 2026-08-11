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
  Lock,
  Trash2,
  CheckCheck,
  MousePointer,
  Pin
} from 'lucide-react';
import api from '../services/api';
import VoiceAssistant from './VoiceAssistant';
import ConfirmModal from './ConfirmModal';
import { useTheme } from '../context/ThemeContext';
import useBodyScrollLock from '../hooks/useBodyScrollLock';

const AppLayout = ({ children }) => {
  const { user, logout, updateProfileState } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  // Synchronously initialize sidebarPinned from localStorage to prevent UI flickering on page load
  const [sidebarPinned, setSidebarPinned] = useState(() => {
    const saved = localStorage.getItem('maxxfit_sidebar_pinned');
    if (saved !== null) {
      return saved === 'true';
    }
    return user?.sidebarPinned ?? false;
  });

  const [isHovered, setIsHovered] = useState(false);

  // Synchronously initialize sidebarWidth from localStorage (default 280, min 80, max 420)
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem('maxxfit_sidebar_width');
    const num = Number(saved);
    if (!isNaN(num) && num >= 80 && num <= 420) {
      return num;
    }
    return user?.sidebarWidth || 280;
  });

  const [isDragging, setIsDragging] = useState(false);

  // Derived state: expanded when mouse is hovered (or when pinned with width > 130px)
  const isExpanded = sidebarPinned ? sidebarWidth > 130 : isHovered;

  // Synchronize state when backend user profile loads
  useEffect(() => {
    if (user && user.sidebarPinned !== undefined) {
      if (localStorage.getItem('maxxfit_sidebar_pinned') === null) {
        setSidebarPinned(user.sidebarPinned);
        localStorage.setItem('maxxfit_sidebar_pinned', String(user.sidebarPinned));
      }
    }
    if (user && user.sidebarWidth) {
      if (!localStorage.getItem('maxxfit_sidebar_width')) {
        setSidebarWidth(user.sidebarWidth);
        localStorage.setItem('maxxfit_sidebar_width', String(user.sidebarWidth));
      }
    }
  }, [user]);

  // Listen for storage events for instant cross-tab synchronization
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'maxxfit_sidebar_pinned' && e.newValue !== null) {
        setSidebarPinned(e.newValue === 'true');
      }
      if (e.key === 'maxxfit_sidebar_width' && e.newValue) {
        const val = Number(e.newValue);
        if (!isNaN(val) && val >= 80 && val <= 420) {
          setSidebarWidth(val);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Optimistic preference update handler for single pin toggle
  const handleTogglePin = async (e) => {
    if (e) e.stopPropagation();
    const nextPinned = !sidebarPinned;
    const prevPinned = sidebarPinned;

    // Optimistically update React state & localStorage
    setSidebarPinned(nextPinned);
    localStorage.setItem('maxxfit_sidebar_pinned', String(nextPinned));

    if (updateProfileState && user) {
      updateProfileState({
        ...user,
        sidebarPinned: nextPinned,
      });
    }

    // Trigger cross-tab storage notification
    window.dispatchEvent(new Event('storage'));

    try {
      await api.put('/profile', { sidebarPinned: nextPinned });
    } catch (err) {
      console.error('Failed to persist sidebarPinned to backend:', err);
      // Rollback on network failure
      setSidebarPinned(prevPinned);
      localStorage.setItem('maxxfit_sidebar_pinned', String(prevPinned));
      if (updateProfileState && user) {
        updateProfileState({
          ...user,
          sidebarPinned: prevPinned,
        });
      }
    }
  };

  // Helper for saving custom sidebar width to local state, storage, and backend
  const saveSidebarWidth = async (newWidth) => {
    const clamped = Math.max(80, Math.min(420, newWidth));
    setSidebarWidth(clamped);
    localStorage.setItem('maxxfit_sidebar_width', String(clamped));

    if (updateProfileState && user) {
      updateProfileState({
        ...user,
        sidebarWidth: clamped,
      });
    }

    window.dispatchEvent(new Event('storage'));

    try {
      await api.put('/profile', { sidebarWidth: clamped });
    } catch (err) {
      console.error('Failed to persist sidebarWidth to backend:', err);
    }
  };

  // Mouse drag handler for 60 FPS smooth sidebar resizing down to 80px (logos only)
  const handleMouseDownResize = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);

    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    let animationFrameId = null;

    const handleMouseMove = (moveEvent) => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);

      animationFrameId = requestAnimationFrame(() => {
        const newWidth = Math.max(80, Math.min(420, moveEvent.clientX));
        setSidebarWidth(newWidth);
        localStorage.setItem('maxxfit_sidebar_width', String(newWidth));
        window.dispatchEvent(new Event('storage'));
      });
    };

    const handleMouseUp = (upEvent) => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      setIsDragging(false);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';

      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);

      const finalWidth = Math.max(80, Math.min(420, upEvent.clientX));
      saveSidebarWidth(finalWidth);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Double-click reset to default width (280px)
  const handleDoubleClickReset = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const defaultWidth = 280;
    saveSidebarWidth(defaultWidth);
  };

  // Keyboard accessibility handler for resize handle (Left, Right, Home, End)
  const handleResizeKeyDown = (e) => {
    let delta = 0;
    if (e.key === 'ArrowLeft') delta = -10;
    else if (e.key === 'ArrowRight') delta = 10;
    else if (e.key === 'Home') {
      e.preventDefault();
      saveSidebarWidth(80);
      return;
    } else if (e.key === 'End') {
      e.preventDefault();
      saveSidebarWidth(420);
      return;
    } else {
      return;
    }
    e.preventDefault();
    saveSidebarWidth(sidebarWidth + delta);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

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
  useBodyScrollLock(mobileMenuOpen || showPrompt);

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

  const handleDeleteNotification = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  };

  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return '';
    const now = new Date();
    const date = new Date(timestamp);
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const unreadCount = Array.isArray(notifications) ? notifications.filter(n => n && !n.read).length : 0;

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
    { name: 'AI Coach', path: '/ai-coach', icon: Sparkles },
    { name: 'Fitness Twin', path: '/fitness-twin', icon: Brain },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  const handleOpenLogoutConfirm = () => {
    setShowLogoutModal(true);
  };

  const handleConfirmLogout = () => {
    setShowLogoutModal(false);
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
        animate={{ width: isExpanded ? (sidebarPinned ? sidebarWidth : 280) : 80 }}
        transition={isDragging ? { duration: 0 } : { type: 'spring', stiffness: 220, damping: 26 }}
        onMouseEnter={!sidebarPinned ? handleMouseEnter : undefined}
        onMouseLeave={!sidebarPinned ? handleMouseLeave : undefined}
        className="hidden md:flex flex-col bg-navy-light/35 border-r border-gold/10 shrink-0 sticky top-0 h-screen p-4 justify-between z-20 backdrop-blur-md overflow-hidden select-none relative"
      >
        <div className="flex flex-col flex-1 min-h-0 space-y-4">
          {/* Logo Header */}
          <div className={`flex items-center justify-between shrink-0 ${!isExpanded ? 'justify-center' : ''}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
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
          </div>

          {/* Single Animated Toggle Switch: 📌 Pin Sidebar */}
          <div
            className={`shrink-0 bg-navy-light/40 border border-gold/10 rounded-xl p-1.5 transition-all ${!isExpanded ? 'flex flex-col items-center justify-center p-1' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              role="switch"
              aria-checked={sidebarPinned}
              aria-label="Pin Sidebar"
              tabIndex={0}
              onClick={handleTogglePin}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleTogglePin(e);
                }
              }}
              className={`group flex items-center ${isExpanded ? 'justify-between' : 'justify-center'} gap-2 w-full p-1.5 rounded-lg bg-navy-card/80 border border-gold/15 hover:border-gold/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer transition-all duration-300 select-none`}
              title={sidebarPinned ? "Unpin Sidebar (Enable Hover Mode)" : "Pin Sidebar (Keep Expanded)"}
            >
              {isExpanded ? (
                <>
                  {/* Constant Label: 📌 Pin Sidebar */}
                  <div className="flex items-center gap-2 text-xs font-bold text-snow group-hover:text-gold transition-colors">
                    <Pin className={`h-4 w-4 transition-transform duration-300 ${sidebarPinned ? 'text-gold rotate-45 scale-110' : 'text-snow-dim'}`} />
                    <span className="tracking-wide">Pin Sidebar</span>
                  </div>

                  {/* Single Toggle Switch Outer Track & Inner Thumb */}
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`w-11 h-6 rounded-full p-0.5 transition-all duration-300 relative flex items-center shrink-0 ${
                      sidebarPinned
                        ? 'bg-gold shadow-md shadow-gold/25'
                        : 'bg-navy-dark/90 border border-gold/20'
                    }`}
                  >
                    <motion.div
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className={`w-5 h-5 rounded-full shadow-md transition-colors ${
                        sidebarPinned ? 'bg-navy' : 'bg-snow-dim'
                      }`}
                      style={{
                        marginLeft: sidebarPinned ? 'calc(100% - 20px)' : '0px'
                      }}
                    />
                  </motion.div>
                </>
              ) : (
                /* Collapsed View Mini Pin Switch Icon */
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className={`p-1.5 rounded-lg transition-all duration-300 shadow-sm flex flex-col items-center justify-center ${
                    sidebarPinned
                      ? 'bg-gold text-navy font-bold shadow-gold/25'
                      : 'bg-gold/15 text-gold border border-gold/25 hover:bg-gold/25'
                  }`}
                >
                  <Pin className={`h-4 w-4 transition-transform ${sidebarPinned ? 'rotate-45' : ''}`} />
                  <span className="text-[8px] font-black tracking-tighter uppercase mt-0.5">
                    {sidebarPinned ? 'Pinned' : 'Pin'}
                  </span>
                </motion.div>
              )}
            </div>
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
            onClick={handleOpenLogoutConfirm}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 border border-transparent hover:border-red-200 dark:hover:border-red-500/10 transition-all cursor-pointer ${!isExpanded ? 'justify-center px-0' : ''
              }`}
            title={!isExpanded ? 'Logout' : ''}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {isExpanded && <span className="text-xs">Logout</span>}
          </button>
        </div>

        {/* Draggable Resize Handle (Pinned Mode Only) */}
        {sidebarPinned && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-valuemin={80}
            aria-valuemax={420}
            aria-valuenow={sidebarWidth}
            aria-label="Resize Sidebar Width"
            tabIndex={0}
            onMouseDown={handleMouseDownResize}
            onDoubleClick={handleDoubleClickReset}
            onKeyDown={handleResizeKeyDown}
            className={`absolute right-0 top-0 bottom-0 w-2.5 cursor-col-resize z-30 group flex items-center justify-center transition-colors ${
              isDragging ? 'bg-gold/60 shadow-lg shadow-gold/30' : 'hover:bg-gold/30 border-r border-gold/15'
            }`}
            title="Drag to resize, double-click to reset (280px)"
          >
            <div className={`w-0.5 h-10 rounded-full transition-colors ${isDragging ? 'bg-navy font-bold' : 'bg-gold/40 group-hover:bg-gold'}`} />
          </div>
        )}
      </motion.aside>

      <div className="flex-1 flex flex-col min-w-0 md:h-screen md:overflow-hidden">
        {/* Top Header - Shared on Desktop and Mobile */}
        <header className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 bg-navy-light/35 border-b border-gold/10 sticky top-0 z-20 backdrop-blur-md shrink-0">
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
                      className="fixed inset-x-3 top-16 sm:inset-auto sm:right-0 sm:top-full sm:mt-3 sm:w-80 max-h-[80vh] sm:max-h-96 overflow-y-auto bg-navy-card border border-gold/20 rounded-2xl shadow-2xl z-40 p-4 space-y-3"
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
                              className={`pt-2.5 first:pt-0 flex items-start justify-between gap-2.5 group ${!notif.read ? 'text-snow' : 'text-snow-dim opacity-85'}`}
                            >
                              <div className="space-y-0.5 flex-1 min-w-0">
                                <p className={`text-[11px] leading-relaxed ${!notif.read ? 'font-bold text-snow' : 'font-medium text-snow-dim'}`}>
                                  {notif.message}
                                </p>
                                <span className="text-[9px] text-amber-600 dark:text-amber-400/90 font-semibold block">
                                  {formatRelativeTime(notif.timestamp)}
                                </span>
                              </div>

                              <div className="flex items-center gap-1 shrink-0 self-center">
                                {!notif.read && (
                                  <button
                                    onClick={() => handleMarkAsRead(notif._id)}
                                    className="p-1 rounded bg-gold/15 text-gold hover:bg-gold hover:text-navy text-[9px] font-bold transition-all cursor-pointer"
                                    title="Mark as read"
                                  >
                                    <CheckCheck size={13} />
                                  </button>
                                )}
                                <button
                                  onClick={(e) => handleDeleteNotification(notif._id, e)}
                                  className="p-1 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer"
                                  title="Delete notification"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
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
            <>
              {/* Dimmed backdrop overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => setMobileMenuOpen(false)}
                className="md:hidden fixed inset-0 bg-black/40 z-40 backdrop-blur-xs"
              />

              {/* Floating Mobile Nav Menu Card */}
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="md:hidden fixed inset-x-3 top-[62px] max-h-[calc(100dvh-80px)] bg-navy-card border border-gold/20 rounded-2xl shadow-2xl z-50 p-4 space-y-3 overflow-y-auto overscroll-contain flex flex-col"
              >
                <div className="flex items-center justify-between pb-2 border-b border-gold/10 shrink-0">
                  <span className="text-xs font-black uppercase tracking-wider text-gold">Navigation Menu</span>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1 rounded-lg text-snow-dim hover:text-snow hover:bg-navy-light/40 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav className="space-y-1 overflow-y-auto pr-0.5 flex-1 scrollbar-thin">
                  {navItems.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) => `
                        flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all
                        ${isActive
                          ? 'bg-gold text-navy shadow-md font-bold'
                          : 'text-snow-dim hover:text-snow hover:bg-navy-light/50 active:bg-navy-light/70'
                        }
                      `}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      <span>{item.name}</span>
                    </NavLink>
                  ))}
                </nav>

                <div className="pt-3 border-t border-gold/10 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-gold/15 flex items-center justify-center text-gold font-bold text-xs border border-gold/20 shrink-0">
                      {getInitials(user?.profile?.name || user?.email)}
                    </div>
                    <div className="min-w-0 max-w-[170px]">
                      <h4 className="text-xs font-bold text-snow truncate">{user?.profile?.name || 'Athlete'}</h4>
                      <p className="text-[10px] text-snow-dim truncate">{user?.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleOpenLogoutConfirm();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 border border-transparent hover:border-red-500/20 transition-all cursor-pointer"
                    title="Logout"
                    aria-label="Logout"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Main content body */}
        <main className="flex-1 p-4 sm:p-6 md:p-10 relative overflow-y-auto">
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
              className="glass-panel w-full max-w-md rounded-2xl border border-gold/20 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto overscroll-contain"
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

      {/* Logout Confirmation Modal */}
      <ConfirmModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleConfirmLogout}
        title="Log Out of MaxxFit?"
        message="Are you sure you want to sign out?"
        confirmText="Log Out"
        cancelText="Cancel"
        icon={LogOut}
        isDestructive={true}
      >
        {user && (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-navy/40 dark:bg-navy/60 border border-gold/10">
            <div className="h-9 w-9 rounded-full bg-gold/15 border border-gold/20 flex items-center justify-center text-gold font-bold text-xs shrink-0">
              {getInitials(user?.profile?.name || user?.email)}
            </div>
            <div className="overflow-hidden text-left">
              <p className="text-xs font-bold text-snow truncate">{user?.profile?.name || 'Athlete'}</p>
              <p className="text-[11px] text-snow-dim truncate">{user?.email}</p>
            </div>
          </div>
        )}
      </ConfirmModal>
    </div>
  );
};

export default AppLayout;
