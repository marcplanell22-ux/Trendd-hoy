import React, { useState, useEffect } from 'react';
import { Users, Plus, Clock, CheckCircle, X, UserPlus, Send, Star } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiClient } from '../services/apiClient';

interface CollabProject {
  id: string;
  title: string;
  description?: string;
  ownerUserId: string;
  ownerUsername: string;
  ownerAvatar: string;
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
  memberCount: number;
  members?: CollabMember[];
}

interface CollabMember {
  projectId: string;
  userId: string;
  username: string;
  userAvatar: string;
  role: string;
  status: 'invited' | 'accepted' | 'declined';
  invitedAt: Date;
  respondedAt?: Date;
}

interface CollabInvite {
  projectId: string;
  projectTitle: string;
  ownerUsername: string;
  ownerAvatar: string;
  role: string;
  invitedAt: Date;
  status: 'invited';
}

const Collaborations: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'projects' | 'invites'>('projects');
  const [projects, setProjects] = useState<CollabProject[]>([]);
  const [invites, setInvites] = useState<CollabInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState<string | null>(null);
  
  // Form states
  const [newProject, setNewProject] = useState({ title: '', description: '' });
  const [inviteForm, setInviteForm] = useState({ userId: '', role: '' });

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Cargar proyectos del usuario
      const projectsResponse = await apiClient.getUserProjects();
      if (projectsResponse.success && projectsResponse.data) {
        setProjects(projectsResponse.data);
      }
      
      // Cargar invitaciones pendientes
      const invitesResponse = await apiClient.getUserInvites();
      if (invitesResponse.success && invitesResponse.data) {
        setInvites(invitesResponse.data);
      }
    } catch (error) {
      console.error('Error loading collaboration data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newProject.title.trim()) return;

    try {
      const response = await apiClient.createCollabProject({
        title: newProject.title.trim(),
        description: newProject.description.trim() || undefined
      });
      
      if (response.success) {
        setNewProject({ title: '', description: '' });
        setShowCreateModal(false);
        loadData(); // Recargar datos
      }
    } catch (error) {
      console.error('Error creating project:', error);
    }
  };

  const handleInviteUser = async (projectId: string) => {
    if (!inviteForm.userId.trim() || !inviteForm.role.trim()) return;

    try {
      const response = await apiClient.inviteToProject(projectId, user!.id, {
        userId: inviteForm.userId.trim(),
        role: inviteForm.role.trim()
      });
      
      if (response.success) {
        setInviteForm({ userId: '', role: '' });
        setShowInviteModal(null);
        loadData(); // Recargar datos
      }
    } catch (error) {
      console.error('Error inviting user:', error);
    }
  };

  const handleRespondInvite = async (projectId: string, action: 'accept' | 'decline') => {
    try {
      const response = await apiClient.respondToInvite(projectId, user!.id, { action });
      
      if (response.success) {
        loadData(); // Recargar datos
      }
    } catch (error) {
      console.error('Error responding to invite:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <Clock className="text-yellow-400" size={16} />;
      case 'in_progress': return <Users className="text-blue-400" size={16} />;
      case 'completed': return <CheckCircle className="text-green-400" size={16} />;
      default: return <X className="text-gray-400" size={16} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'text-yellow-400';
      case 'in_progress': return 'text-blue-400';
      case 'completed': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading collaborations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="sticky top-16 bg-black/90 backdrop-blur-lg border-b border-gray-800 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Users className="text-purple-400" size={28} />
              <div>
                <h1 className="text-2xl font-bold text-white">Collaboratory</h1>
                <p className="text-gray-400">Create together, grow together</p>
              </div>
            </div>
            
            <button 
              onClick={() => setShowCreateModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
            >
              <Plus size={20} />
              <span>New Project</span>
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center space-x-1 mt-4">
            {[
              { id: 'projects', label: `My Projects (${projects.length})`, icon: Users },
              { id: 'invites', label: `Invitations (${invites.length})`, icon: UserPlus }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Projects Tab */}
        {activeTab === 'projects' && (
          <div className="space-y-6">
            {projects.length === 0 ? (
              <div className="text-center py-12">
                <Users size={64} className="text-gray-600 mx-auto mb-4" />
                <h2 className="text-xl text-gray-400 mb-2">No projects yet</h2>
                <p className="text-gray-500 mb-6">Start your first collaboration project</p>
                <button 
                  onClick={() => setShowCreateModal(true)}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
                >
                  Create Project
                </button>
              </div>
            ) : (
              <div className="grid gap-6">
                {projects.map((project) => (
                  <div key={project.id} className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                    {/* Project Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-xl font-bold text-white">{project.title}</h3>
                          <div className="flex items-center space-x-1">
                            {getStatusIcon(project.status)}
                            <span className={`text-sm font-medium capitalize ${getStatusColor(project.status)}`}>
                              {project.status.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                        {project.description && (
                          <p className="text-gray-300 mb-3">{project.description}</p>
                        )}
                        <div className="flex items-center space-x-4 text-sm text-gray-400">
                          <span>Created {new Date(project.createdAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>{project.memberCount} member{project.memberCount !== 1 ? 's' : ''}</span>
                        </div>
                      </div>
                      
                      {project.ownerUserId === user?.id && (
                        <button 
                          onClick={() => setShowInviteModal(project.id)}
                          className="px-3 py-1 bg-purple-600 text-white rounded-full text-sm hover:bg-purple-700 transition-colors flex items-center space-x-1"
                        >
                          <UserPlus size={14} />
                          <span>Invite</span>
                        </button>
                      )}
                    </div>

                    {/* Project Members */}
                    {project.members && project.members.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-300 mb-3">Team Members</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {project.members.map((member) => (
                            <div key={`${member.projectId}-${member.userId}`} className="flex items-center space-x-3 p-3 bg-gray-800/30 rounded-lg">
                              <img
                                src={member.userAvatar}
                                alt={member.username}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                              <div className="flex-1">
                                <div className="flex items-center space-x-2">
                                  <p className="font-medium text-white">{member.username}</p>
                                  <span className="text-xs text-purple-400 bg-purple-400/20 px-2 py-1 rounded-full">
                                    {member.role}
                                  </span>
                                </div>
                                <p className={`text-xs ${
                                  member.status === 'accepted' ? 'text-green-400' :
                                  member.status === 'declined' ? 'text-red-400' : 'text-yellow-400'
                                }`}>
                                  {member.status === 'accepted' ? '✓ Joined' :
                                   member.status === 'declined' ? '✗ Declined' : '⏱ Pending'}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Invitations Tab */}
        {activeTab === 'invites' && (
          <div className="space-y-6">
            {invites.length === 0 ? (
              <div className="text-center py-12">
                <UserPlus size={64} className="text-gray-600 mx-auto mb-4" />
                <h2 className="text-xl text-gray-400 mb-2">No pending invitations</h2>
                <p className="text-gray-500">When others invite you to collaborate, they'll appear here</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {invites.map((invite) => (
                  <div key={invite.projectId} className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <img
                          src={invite.ownerAvatar}
                          alt={invite.ownerUsername}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        <div>
                          <div className="flex items-center space-x-2 mb-1">
                            <h3 className="text-lg font-bold text-white">{invite.projectTitle}</h3>
                            <span className="text-xs text-purple-400 bg-purple-400/20 px-2 py-1 rounded-full">
                              {invite.role}
                            </span>
                          </div>
                          <p className="text-gray-300">
                            <span className="text-purple-400">@{invite.ownerUsername}</span> invited you to collaborate
                          </p>
                          <p className="text-sm text-gray-500">
                            {new Date(invite.invitedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <button 
                          onClick={() => handleRespondInvite(invite.projectId, 'decline')}
                          className="px-4 py-2 bg-gray-700 text-white rounded-full hover:bg-gray-600 transition-colors flex items-center space-x-1"
                        >
                          <X size={16} />
                          <span>Decline</span>
                        </button>
                        <button 
                          onClick={() => handleRespondInvite(invite.projectId, 'accept')}
                          className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200 flex items-center space-x-1"
                        >
                          <CheckCircle size={16} />
                          <span>Accept</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl w-full max-w-md">
            <div className="p-6">
              <h2 className="text-xl font-bold text-white mb-4">Create New Project</h2>
              <form onSubmit={handleCreateProject} className="space-y-4">
                <div>
                  <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-2">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    id="title"
                    value={newProject.title}
                    onChange={(e) => setNewProject(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Enter project title"
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                    required
                    maxLength={100}
                  />
                </div>
                
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-2">
                    Description
                  </label>
                  <textarea
                    id="description"
                    value={newProject.description}
                    onChange={(e) => setNewProject(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe your collaboration project..."
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none h-24"
                  />
                </div>
                
                <div className="flex items-center space-x-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
                  >
                    Create
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Invite User Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl w-full max-w-md">
            <div className="p-6">
              <h2 className="text-xl font-bold text-white mb-4">Invite Collaborator</h2>
              <div className="space-y-4">
                <div>
                  <label htmlFor="userId" className="block text-sm font-medium text-gray-300 mb-2">
                    User ID or Username *
                  </label>
                  <input
                    type="text"
                    id="userId"
                    value={inviteForm.userId}
                    onChange={(e) => setInviteForm(prev => ({ ...prev, userId: e.target.value }))}
                    placeholder="@username or user ID"
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                    required
                  />
                </div>
                
                <div>
                  <label htmlFor="role" className="block text-sm font-medium text-gray-300 mb-2">
                    Role *
                  </label>
                  <select
                    id="role"
                    value={inviteForm.role}
                    onChange={(e) => setInviteForm(prev => ({ ...prev, role: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500"
                    required
                  >
                    <option value="">Select role...</option>
                    <option value="Editor">Editor</option>
                    <option value="Musician">Musician</option>
                    <option value="Dancer">Dancer</option>
                    <option value="Artist">Artist</option>
                    <option value="Cameraman">Cameraman</option>
                    <option value="Voice Actor">Voice Actor</option>
                    <option value="Writer">Writer</option>
                  </select>
                </div>
                
                <div className="flex items-center space-x-3 pt-4">
                  <button 
                    onClick={() => setShowInviteModal(null)}
                    className="flex-1 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => handleInviteUser(showInviteModal)}
                    className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200 flex items-center justify-center space-x-2"
                  >
                    <Send size={16} />
                    <span>Send Invite</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Collaborations;