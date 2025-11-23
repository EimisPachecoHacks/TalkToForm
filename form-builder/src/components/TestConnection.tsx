import React, { useState } from 'react';
import { watsonxService } from '../services/watsonxService';

const TestConnection: React.FC = () => {
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const testConnection = async () => {
    setConnectionStatus('testing');
    setErrorMessage('');
    
    try {
      const result = await watsonxService.testConnection();
      
      if (result.success) {
        setConnectionStatus('success');
      } else {
        setConnectionStatus('error');
        setErrorMessage(result.error || 'Connection failed');
      }
    } catch (error: any) {
      setConnectionStatus('error');
      setErrorMessage(error.message || 'Failed to connect to IBM watsonx.ai');
    }
  };

  const getStatusIcon = () => {
    switch (connectionStatus) {
      case 'testing':
        return '🔄';
      case 'success':
        return '✅';
      case 'error':
        return '❌';
      default:
        return '🔌';
    }
  };

  const getStatusText = () => {
    switch (connectionStatus) {
      case 'testing':
        return 'Testing connection...';
      case 'success':
        return 'Connected to IBM watsonx.ai';
      case 'error':
        return 'Connection failed';
      default:
        return 'Test IBM watsonx.ai Connection';
    }
  };

  return (
    <div className="test-connection">
      <div className="connection-header">
        <h3>🔗 IBM watsonx.ai Connection</h3>
        <p>Verify connection to IBM watsonx.ai services</p>
      </div>
      
      <div className="connection-status">
        <div className={`status-indicator ${connectionStatus}`}>
          <span className="status-icon">{getStatusIcon()}</span>
          <span className="status-text">{getStatusText()}</span>
        </div>
        
        {connectionStatus === 'error' && errorMessage && (
          <div className="error-message">
            <p>{errorMessage}</p>
          </div>
        )}
        
        {connectionStatus === 'success' && (
          <div className="success-details">
            <ul>
              <li>✓ Model: granite-13b-instruct-v2</li>
              <li>✓ Region: us-south</li>
              <li>✓ Authentication: Bearer Token</li>
              <li>✓ Real-time AI form generation</li>
            </ul>
          </div>
        )}
      </div>
      
      <button 
        onClick={testConnection}
        disabled={connectionStatus === 'testing'}
        className="test-btn"
      >
        {connectionStatus === 'testing' ? 'Testing...' : 'Test Connection'}
      </button>
    </div>
  );
};

export default TestConnection;
