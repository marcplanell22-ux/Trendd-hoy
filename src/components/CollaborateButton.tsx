import React, { useState } from 'react';
import { Users, Plus, Send, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiClient } from '../services/apiClient';

interface CollaborateButtonProps {
  targetUserId: string;
  targetUsername: string;
  targetAvatar?: string;
  size?: 'sm' | 'md' | 'lg';
}

const CollaborateButton: React.FC<CollaborateButtonProps> = ({
  targetUserId,
  targetUsername,
  targetAvatar,
  size = 'md'
}) => {
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'new' | 'existing'>('new');
  const [loading, setLoading] = useState(false);
  
  // New project form
  const [newProject, setNewProject] = useState({
    title: '',
    description: '',
    role: 'Collaborator'
  });

  // Existing projects (would be loaded from API in real app)
  const [existingProjects] = useState([
    { id: 'proj_1', title: 'Summer Music Video', status: 'open' },
    { id: 'proj_2', title: 'Art Challenge Collab', status: 'in_progress' }
  ]);

  const [selectedProject, setSelectedProject] = useState('');
  const [selectedRole, setSelectedRole] = useState('Collaborator');

  const sizeClasses = {
    sm: 'px-3 py-1 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg'
  };

  const iconSizes = {
    sm: 16,
    md: 20,
    lg: 24
  };

  if (!user || user.id === targetUserId) {
    return null; // Don't show collaborate button for self
  }

  const handleCreateAndInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProject.title.trim() || !newProject.role.trim()) return;

    setLoading(true);
    try {
      // Create new project
      const projectResponse = await apiClient.createCollabProject(user.id, {
        title: newProject.title.trim(),
        description: newProject.description.trim() || undefined
      });

      if (projectResponse.success && projectResponse.data) {
        // Invite the target user
        await apiClient.inviteToProject(projectResponse.data.id, user.id, {
          userId: targetUserId,
          role: newProject.role
        });

        // Reset form and close modal
        setNewProject({ title: '', description: '', role: 'Collaborator' });
        setShowModal(false);
        
        // Show success message (you could use a toast here)
        alert(`Collaboration invitation sent to @${targetUsername}!`);
      }
    } catch (error) {
      console.error('Error creating collaboration:', error);
      alert('Failed to send collaboration invitation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInviteToExisting = async () => {
    if (!selectedProject || !selectedRole) return;

    setLoading(true);
    try {
      await apiClient.inviteToProject(selectedProject, user.id, {
        userId: targetUserId,
        role: selectedRole
      });

      setShowModal(false);
      setSelectedProject('');
      setSelectedRole('Collaborator');
      
      alert(`Invitation sent to @${targetUsername}!`);
    } catch (error) {
      console.error('Error inviting to project:', error);
      alert('Failed to send invitation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className={`flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200 ${sizeClasses[size]}`}
      >
        <Users size={iconSizes[size]} />
        <span>Collaborate</span>
      </button>

      {/* Collaboration Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-700">
              <div className="flex items-center space-x-3">
                <img
                  src={targetAvatar || 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?w=400'}
                  alt={targetUsername}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <h2 className="text-xl font-bold text-white">Collaborate with @{targetUsername}</h2>
                  <p className="text-gray-400 text-sm">Start creating together</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 text-gray-400 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-700">
              <button
                onClick={() => setActiveTab('new')}
                className={`flex-1 py-3 px-6 text-center font-medium transition-colors ${
                  activeTab === 'new'
                    ? 'text-white border-b-2 border-purple-500'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <Plus size={16} />
                  <span>New Project</span>
                </div>
              </button>
              <button
                onClick={() => setActiveTab('existing')}
                className={`flex-1 py-3 px-6 text-center font-medium transition-colors ${
                  activeTab === 'existing'
                    ? 'text-white border-b-2 border-purple-500'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <Users size={16} />
                  <span>Existing Project</span>
                </div>
              </button>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[60vh] overflow-y-auto">
              {activeTab === 'new' ? (
                <form onSubmit={handleCreateAndInvite} className="space-y-4">
                  <div>
                    <label htmlFor="new-title" className="block text-sm font-medium text-gray-300 mb-2">
                      Project Title *
                    </label>
                    <input
                      type="text"
                      id="new-title"
                      value={newProject.title}
                      onChange={(e) => setNewProject(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Enter project title"
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                      required
                      maxLength={100}
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="new-description" className="block text-sm font-medium text-gray-300 mb-2">
                      Description
                    </label>
                    <textarea
                      id="new-description"
                      value={newProject.description}
                      onChange={(e) => setNewProject(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Describe your collaboration idea..."
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none h-24"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="new-role" className="block text-sm font-medium text-gray-300 mb-2">
                      Role for @{targetUsername} *
                    </label>
                    <select
                      id="new-role"
                      value={newProject.role}
                      onChange={(e) => setNewProject(prev => ({ ...prev, role: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500"
                      required
                    >
                      <option value="Collaborator">Collaborator</option>
                      <option value="Editor">Editor</option>
                      <option value="Musician">Musician</option>
                      <option value="Dancer">Dancer</option>
                      <option value="Artist">Artist</option>
                      <option value="Cameraman">Cameraman</option>
                      <option value="Voice Actor">Voice Actor</option>
                      <option value="Writer">Writer</option>
                    </select>
                  </div>
                  
                  <button
                    type="submit"
                    disabled={loading || !newProject.title.trim()}
                    className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {loading ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    ) : (
                      <>
                        <Send size={16} />
                        <span>Create & Invite</span>
                      </>
                    )}
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="existing-project" className="block text-sm font-medium text-gray-300 mb-2">
                      Select Project *
                    </label>
                    <select
                      id="existing-project"
                      value={selectedProject}
                      onChange={(e) => setSelectedProject(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500"
                      required
                    >
                      <option value="">Choose a project...</option>
                      {existingProjects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.title} ({project.status})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label htmlFor="existing-role" className="block text-sm font-medium text-gray-300 mb-2">
                      Role for @{targetUsername} *
                    </label>
                    <select
                      id="existing-role"
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500"
                      required
                    >
                      <option value="Collaborator">Collaborator</option>
                      <option value="Editor">Editor</option>
                      <option value="Musician">Musician</option>
                      <option value="Dancer">Dancer</option>
                      <option value="Artist">Artist</option>
                      <option value="Cameraman">Cameraman</option>
                      <option value="Voice Actor">Voice Actor</option>
                      <option value="Writer">Writer</option>
                    </select>
                  </div>
                  
                  <button
                    onClick={handleInviteToExisting}
                    disabled={loading || !selectedProject || !selectedRole}
                    className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {loading ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    ) : (
                      <>
                        <Send size={16} />
                        <span>Send Invitation</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CollaborateButton;