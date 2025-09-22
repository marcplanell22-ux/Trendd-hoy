import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { User, Shield, Bell, HelpCircle, LogOut, Smartphone, KeyRound, Eye, ArrowLeft, Save, Loader, Check, X } from 'lucide-react';
import { apiClient, UpdateProfileRequest, NotificationSettings, ChangePasswordRequest } from '../services/apiClient';

type SettingsSection = 'profile' | 'security' | 'notifications' | 'privacy' | 'help';

const SettingsPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<SettingsSection>('profile');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Estados para perfil
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  
  // Estados para notificaciones
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings | null>(null);
  const [notificationsSaving, setNotificationsSaving] = useState(false);
  const [notificationsSaved, setNotificationsSaved] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(true);

  // Estados para cambio de contraseña
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordChanging, setPasswordChanging] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Cargar configuraciones al montar el componente
  useEffect(() => {
    loadNotificationSettings();
  }, []);

  const loadNotificationSettings = async () => {
    setNotificationsLoading(true);
    try {
      const response = await apiClient.getNotificationSettings();
      if (response.success && response.data) {
        setNotificationSettings(response.data);
      } else {
        console.error('Failed to load notification settings:', response.error);
      }
    } catch (error) {
      console.error('Error loading notification settings:', error);
    } finally {
      setNotificationsLoading(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSaved(false);
    
    try {
      const request: UpdateProfileRequest = {
        username: username.trim(),
        bio: bio.trim() || undefined
      };
      
      const response = await apiClient.updateProfile(request);
      
      if (response.success) {
        setProfileSaved(true);
        setTimeout(() => setProfileSaved(false), 3000);
        console.log('✅ Profile updated successfully');
      } else {
        console.error('❌ Failed to update profile:', response.error);
        alert(response.error || 'Failed to update profile');
      }
    } catch (error) {
      console.error('❌ Profile update error:', error);
      alert('Failed to update profile. Please try again.');
    } finally {
      setProfileSaving(false);
    }
  };
  
  const handleNotificationsSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notificationSettings) return;
    
    setNotificationsSaving(true);
    setNotificationsSaved(false);
    
    try {
      const response = await apiClient.updateNotificationSettings(notificationSettings);
      
      if (response.success) {
        setNotificationsSaved(true);
        setTimeout(() => setNotificationsSaved(false), 3000);
        console.log('✅ Notification settings updated successfully');
      } else {
        console.error('❌ Failed to update notification settings:', response.error);
        alert(response.error || 'Failed to update notification settings');
      }
    } catch (error) {
      console.error('❌ Notification settings update error:', error);
      alert('Failed to update notification settings. Please try again.');
    } finally {
      setNotificationsSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }
    
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters');
      return;
    }
    
    setPasswordChanging(true);
    setPasswordChanged(false);
    
    try {
      const request: ChangePasswordRequest = {
        currentPassword,
        newPassword
      };
      
      const response = await apiClient.changePassword(request);
      
      if (response.success) {
        setPasswordChanged(true);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPasswordChanged(false), 3000);
        console.log('✅ Password changed successfully');
      } else {
        setPasswordError(response.error || 'Failed to change password');
      }
    } catch (error) {
      console.error('❌ Password change error:', error);
      setPasswordError('Failed to change password. Please try again.');
    } finally {
      setPasswordChanging(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const handleBack = () => {
    navigate(-1);
  };

  const updateNotificationSetting = (key: keyof NotificationSettings, value: boolean) => {
    if (notificationSettings) {
      setNotificationSettings(prev => prev ? { ...prev, [key]: value } : prev);
    }
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'profile':
        return (
          <div className="space-y-6">
            <div className="flex items-center space-x-6">
              <div className="gradient-border">
                <img 
                  src={user?.profilePicture} 
                  alt="Avatar" 
                  className="w-20 h-20 rounded-full object-cover"
                />
              </div>
              <div>
                <button 
                  type="button" 
                  className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                >
                  Change Photo
                </button>
                <p className="text-xs text-gray-400 mt-2">PNG, JPG or GIF. Max 5MB.</p>
              </div>
            </div>
            
            <form onSubmit={handleProfileSave} className="space-y-6">
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-300 mb-2">
                  Username
                </label>
                <input 
                  type="text" 
                  id="username" 
                  value={username} 
                  onChange={(e) => setUsername(e.target.value)} 
                  className="w-full bg-gray-900/50 border border-gray-700 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                  required
                />
              </div>
              
              <div>
                <label htmlFor="bio" className="block text-sm font-medium text-gray-300 mb-2">
                  Bio
                </label>
                <textarea 
                  id="bio" 
                  rows={4} 
                  value={bio} 
                  onChange={(e) => setBio(e.target.value)} 
                  className="w-full bg-gray-900/50 border border-gray-700 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 resize-none"
                  placeholder="Tell people about yourself..."
                  maxLength={500}
                />
                <div className="text-xs text-gray-500 mt-1 text-right">
                  {bio.length}/500 characters
                </div>
              </div>
              
              <div className="flex items-center space-x-3 pt-4 border-t border-gray-700">
                <button 
                  type="submit" 
                  disabled={profileSaving}
                  className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                >
                  {profileSaving ? (
                    <Loader size={18} className="animate-spin" />
                  ) : profileSaved ? (
                    <Check size={18} />
                  ) : (
                    <Save size={18} />
                  )}
                  <span>
                    {profileSaving ? 'Saving...' : profileSaved ? 'Saved!' : 'Save Changes'}
                  </span>
                </button>
                
                {profileSaved && (
                  <span className="text-green-400 text-sm">Profile updated successfully!</span>
                )}
              </div>
            </form>
          </div>
        );
        
      case 'security':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <KeyRound className="text-purple-400" size={20} />
                <span>Change Password</span>
              </h3>
              <p className="text-sm text-gray-400 mb-6">
                Use a strong password that you don't use on any other sites.
              </p>
              
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div>
                  <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-300 mb-2">
                    Current Password
                  </label>
                  <input
                    type="password"
                    id="currentPassword"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-gray-900/50 border border-gray-700 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                    required
                  />
                </div>
                
                <div>
                  <label htmlFor="newPassword" className="block text-sm font-medium text-gray-300 mb-2">
                    New Password
                  </label>
                  <input
                    type="password"
                    id="newPassword"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-gray-900/50 border border-gray-700 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                    minLength={8}
                    required
                  />
                </div>
                
                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-300 mb-2">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-gray-900/50 border border-gray-700 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                    minLength={8}
                    required
                  />
                </div>
                
                {passwordError && (
                  <div className="flex items-center space-x-2 text-red-400 text-sm">
                    <X size={16} />
                    <span>{passwordError}</span>
                  </div>
                )}
                
                <div className="flex items-center space-x-3 pt-4">
                  <button 
                    type="submit" 
                    disabled={passwordChanging}
                    className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                  >
                    {passwordChanging ? (
                      <Loader size={18} className="animate-spin" />
                    ) : passwordChanged ? (
                      <Check size={18} />
                    ) : (
                      <KeyRound size={18} />
                    )}
                    <span>
                      {passwordChanging ? 'Updating...' : passwordChanged ? 'Updated!' : 'Update Password'}
                    </span>
                  </button>
                  
                  {passwordChanged && (
                    <span className="text-green-400 text-sm">Password updated successfully!</span>
                  )}
                </div>
              </form>
            </div>
            
            <div className="border-t border-gray-700 pt-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <Smartphone className="text-blue-400" size={20} />
                <span>Two-Factor Authentication (2FA)</span>
              </h3>
              <p className="text-sm text-gray-400 mb-4">
                Add an extra layer of security to your account.
              </p>
              <div className="bg-gray-900/50 p-4 rounded-lg flex items-center justify-between">
                <span className="text-gray-300">
                  Status: <span className="text-red-400 font-semibold">Disabled</span>
                </span>
                <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors">
                  Enable 2FA
                </button>
              </div>
            </div>
          </div>
        );
        
      case 'notifications':
        if (notificationsLoading) {
          return (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Loader size={32} className="animate-spin text-purple-500 mx-auto mb-4" />
                <p className="text-gray-400">Loading notification settings...</p>
              </div>
            </div>
          );
        }
        
        if (!notificationSettings) {
          return (
            <div className="text-center py-12">
              <Bell size={48} className="text-gray-600 mx-auto mb-4" />
              <h3 className="text-gray-400 mb-2">Failed to load settings</h3>
              <button 
                onClick={loadNotificationSettings}
                className="text-purple-400 hover:text-purple-300 transition-colors"
              >
                Try again
              </button>
            </div>
          );
        }
        
        return (
          <form onSubmit={handleNotificationsSave} className="space-y-6">
            <p className="text-sm text-gray-400">
              Choose how you want to be notified. These settings apply to push notifications and in-app notifications.
            </p>
            
            <div className="space-y-4">
              {[
                { 
                  key: 'likesNotifications' as keyof NotificationSettings, 
                  label: 'Likes on your posts', 
                  description: 'Get notified when someone likes your content' 
                },
                { 
                  key: 'commentsNotifications' as keyof NotificationSettings, 
                  label: 'Comments on your posts', 
                  description: 'Get notified when someone comments on your content' 
                },
                { 
                  key: 'followersNotifications' as keyof NotificationSettings, 
                  label: 'New followers', 
                  description: 'Get notified when someone follows you' 
                },
                { 
                  key: 'collaborationInvites' as keyof NotificationSettings, 
                  label: 'Collaboration invites', 
                  description: 'Get notified when other creators invite you to collaborate' 
                },
                { 
                  key: 'trendingAlerts' as keyof NotificationSettings, 
                  label: 'Trending alerts', 
                  description: 'Get notified when your content starts trending' 
                },
                { 
                  key: 'emailNotifications' as keyof NotificationSettings, 
                  label: 'Email notifications', 
                  description: 'Receive weekly summaries and important updates via email' 
                },
                { 
                  key: 'pushNotifications' as keyof NotificationSettings, 
                  label: 'Push notifications', 
                  description: 'Receive notifications on your device' 
                }
              ].map((setting) => (
                <div key={setting.key} className="flex items-center justify-between p-4 bg-gray-900/50 rounded-lg">
                  <div className="flex-1">
                    <div className="text-white font-medium">{setting.label}</div>
                    <div className="text-gray-400 text-sm">{setting.description}</div>
                  </div>
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={notificationSettings[setting.key] as boolean}
                      onChange={(e) => updateNotificationSetting(setting.key, e.target.checked)}
                      className="sr-only"
                      id={`notification-${setting.key}`}
                    />
                    <label
                      htmlFor={`notification-${setting.key}`}
                      className={`block w-12 h-6 rounded-full cursor-pointer transition-colors ${
                        notificationSettings[setting.key] 
                          ? 'bg-purple-600' 
                          : 'bg-gray-600 hover:bg-gray-500'
                      }`}
                    >
                      <span 
                        className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                          notificationSettings[setting.key] ? 'transform translate-x-6' : ''
                        }`}
                      ></span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="flex items-center space-x-3 pt-4 border-t border-gray-700">
              <button 
                type="submit" 
                disabled={notificationsSaving}
                className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors"
              >
                {notificationsSaving ? (
                  <Loader size={18} className="animate-spin" />
                ) : notificationsSaved ? (
                  <Check size={18} />
                ) : (
                  <Save size={18} />
                )}
                <span>
                  {notificationsSaving ? 'Saving...' : notificationsSaved ? 'Saved!' : 'Save Preferences'}
                </span>
              </button>
              
              {notificationsSaved && (
                <span className="text-green-400 text-sm">Preferences updated successfully!</span>
              )}
            </div>
          </form>
        );
        
      case 'privacy':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                <Eye className="text-green-400" size={20} />
                <span>Profile Visibility</span>
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-900/50 rounded-lg">
                  <div>
                    <div className="text-white font-medium">Private Account</div>
                    <div className="text-gray-400 text-sm">Only approved followers can see your posts</div>
                  </div>
                  <div className="relative">
                    <input type="checkbox" className="sr-only" id="private-account" />
                    <label htmlFor="private-account" className="block w-12 h-6 bg-gray-600 rounded-full cursor-pointer">
                      <span className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform"></span>
                    </label>
                  </div>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-gray-900/50 rounded-lg">
                  <div>
                    <div className="text-white font-medium">Allow Comments</div>
                    <div className="text-gray-400 text-sm">Let people comment on your posts</div>
                  </div>
                  <div className="relative">
                    <input type="checkbox" defaultChecked className="sr-only" id="allow-comments" />
                    <label htmlFor="allow-comments" className="block w-12 h-6 bg-purple-600 rounded-full cursor-pointer">
                      <span className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform transform translate-x-6"></span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
        
      case 'help':
        return (
          <div className="space-y-4">
            <button className="w-full flex items-center justify-between p-4 bg-gray-900/50 rounded-lg hover:bg-gray-800/50 transition-colors">
              <div className="flex items-center space-x-3">
                <HelpCircle size={20} className="text-gray-400" />
                <div className="text-left">
                  <div className="text-white font-medium">Help Center</div>
                  <div className="text-gray-400 text-sm">Find answers to common questions</div>
                </div>
              </div>
              <span className="text-gray-400">→</span>
            </button>

            <button className="w-full flex items-center justify-between p-4 bg-gray-900/50 rounded-lg hover:bg-gray-800/50 transition-colors">
              <div className="flex items-center space-x-3">
                <Bell size={20} className="text-gray-400" />
                <div className="text-left">
                  <div className="text-white font-medium">Contact Support</div>
                  <div className="text-gray-400 text-sm">Get help from our team</div>
                </div>
              </div>
              <span className="text-gray-400">→</span>
            </button>

            <div className="p-4 bg-gray-900/50 rounded-lg">
              <h3 className="text-white font-medium mb-2">App Info</h3>
              <div className="space-y-1 text-sm text-gray-400">
                <div>Version: 2.0.0</div>
                <div>Build: ML v2.0 Engine</div>
                <div>Last Updated: {new Date().toLocaleDateString()}</div>
              </div>
            </div>
          </div>
        );
        
      default:
        return null;
    }
  };
  
  const NavItem: React.FC<{ 
    section: SettingsSection; 
    label: string; 
    icon: React.ComponentType<any>;
    description: string;
  }> = ({ section, label, icon: Icon, description }) => (
    <button
      onClick={() => setActiveSection(section)}
      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
        activeSection === section
          ? 'bg-purple-600 text-white'
          : 'text-gray-400 hover:text-white hover:bg-gray-800'
      }`}
    >
      <Icon size={20} />
      <div>
        <div className="font-medium">{label}</div>
        <div className="text-xs opacity-80">{description}</div>
      </div>
    </button>
  );

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 text-white">
      {/* Header */}
      <div className="flex items-center space-x-4 mb-8">
        <button 
          onClick={handleBack}
          className="p-2 text-gray-400 hover:text-white transition-colors md:hidden"
        >
          <ArrowLeft size={24} />
        </button>
        <div>
          <h1 className="text-4xl font-bold">Settings</h1>
          <p className="text-gray-400">Manage your account and preferences</p>
        </div>
      </div>
      
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Navigation Sidebar */}
        <nav className="lg:w-1/4 flex flex-col space-y-2">
          <div className="bg-gray-900/50 rounded-xl border border-gray-700 p-4">
            <NavItem 
              section="profile" 
              label="Profile" 
              icon={User}
              description="Update your info"
            />
            <NavItem 
              section="security" 
              label="Security" 
              icon={Shield}
              description="Password & 2FA"
            />
            <NavItem 
              section="notifications" 
              label="Notifications" 
              icon={Bell}
              description="Manage alerts"
            />
            <NavItem 
              section="privacy" 
              label="Privacy" 
              icon={Eye}
              description="Control visibility"
            />
            <NavItem 
              section="help" 
              label="Help" 
              icon={HelpCircle}
              description="Support & info"
            />
            
            <div className="border-t border-gray-700 pt-4 mt-4">
              <button 
                onClick={() => setShowLogoutConfirm(true)}
                className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg hover:bg-red-600/20 text-red-400 transition-colors"
              >
                <LogOut size={20} />
                <div>
                  <div className="font-medium">Sign Out</div>
                  <div className="text-xs opacity-80">End your session</div>
                </div>
              </button>
            </div>
          </div>
        </nav>

        {/* Settings Content */}
        <main className="flex-1 bg-gray-900/50 border border-gray-700 rounded-xl">
          <div className="p-8">
            {renderSection()}
          </div>
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl w-full max-w-md border border-gray-700">
            <div className="p-6">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
                <LogOut className="text-red-400" size={24} />
                <span>Sign Out</span>
              </h2>
              
              <p className="text-gray-300 mb-6">
                Are you sure you want to sign out of your account?
              </p>
              
              <div className="flex items-center space-x-3">
                <button 
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleLogout}
                  className="flex-1 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors flex items-center justify-center space-x-2"
                >
                  <LogOut size={18} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;