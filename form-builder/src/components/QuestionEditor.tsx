import React, { useState } from 'react';
import { Question } from '../services/watsonxService';
import { watsonxService } from '../services/watsonxService';

interface QuestionEditorProps {
  question: Question;
  onSave: (updatedQuestion: Question) => void;
  onCancel: () => void;
}

const QuestionEditor: React.FC<QuestionEditorProps> = ({ question, onSave, onCancel }) => {
  const [editInstruction, setEditInstruction] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleEdit = async () => {
    if (!editInstruction.trim()) return;
    
    console.log('🎨 QuestionEditor handleEdit called with AI');
    console.log('📝 Edit instruction:', editInstruction);
    console.log('❓ Current question:', question);
    
    setIsProcessing(true);
    
    try {
      // Create a minimal form with just this question for AI editing
      const tempForm = {
        title: 'Temp Form',
        description: '',
        questions: [question]
      };
      
      // Build AI prompt for editing this specific question
      const aiPrompt = `
User wants to edit a form question.

Current question:
- Label: "${question.label}"
- Type: ${question.type}
- Required: ${question.required}
${question.options ? `- Options: ${JSON.stringify(question.options)}` : ''}

User's request: "${editInstruction}"

Instructions:
- Understand the user's natural language request
- Apply the change they want
- Return the complete form with the modified question
- Use appropriate field types based on context
- If user says "change to another" or similar, create a contextually appropriate alternative question
`;
      
      console.log('🤖 Sending to AI for processing...');
      
      // Use the AI service to process the edit
      const editedForm = await watsonxService.editForm(aiPrompt, tempForm);
      
      if (editedForm && editedForm.questions && editedForm.questions.length > 0) {
        const updatedQuestion = editedForm.questions[0];
        console.log('✅ AI processed question:', updatedQuestion);
        onSave(updatedQuestion);
      } else {
        console.error('❌ AI returned invalid response');
        // Fallback - just save the original if AI fails
        onSave(question);
      }
      
    } catch (error) {
      console.error('❌ Error processing edit instruction with AI:', error);
      // Fallback - just save the original if error occurs
      onSave(question);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="question-editor">
      <div className="editor-header">
        <h4>Edit Question: {question.label}</h4>
      </div>
      <div className="editor-content">
        <textarea
          value={editInstruction}
          onChange={(e) => setEditInstruction(e.target.value)}
          placeholder="Describe what you want to change... (e.g., 'Change to Contact Information', 'Make it required', 'Change to dropdown', 'Change this for another one')"
          className="edit-instruction"
          rows={3}
        />
        <div className="editor-actions">
          <button onClick={onCancel} className="btn-cancel">Cancel</button>
          <button 
            onClick={handleEdit} 
            disabled={!editInstruction.trim() || isProcessing}
            className="btn-apply"
          >
            {isProcessing ? 'AI Processing...' : 'Apply Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuestionEditor;