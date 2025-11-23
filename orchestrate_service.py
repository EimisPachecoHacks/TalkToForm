#!/usr/bin/env python3
"""
IBM watsonx Orchestrate Service for Form Publishing and Response Collection
This service handles:
1. Publishing forms to multiple channels (email, web, social)
2. Collecting and managing form responses
3. Automated notifications and follow-ups
4. Real-time analytics and reporting
"""

import os
import json
import logging
import asyncio
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
import uuid
from dataclasses import dataclass, asdict
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

# IBM watsonx Orchestrate imports
try:
    from ibm_watsonx_orchestrate import WatsonxOrchestrate
    from ibm_watsonx_orchestrate.client import Client
    from ibm_watsonx_orchestrate.skills import Skill, SkillInput, SkillOutput
    from ibm_watsonx_orchestrate.workflows import Workflow, WorkflowStep
except ImportError as e:
    logging.warning(f"IBM watsonx Orchestrate not available: {e}")
    # Mock classes for development
    class WatsonxOrchestrate: pass
    class Client: pass
    class Skill: pass
    class Workflow: pass

# Configure logging
logging.basicConfig(level=logging.INFO, format='[%(levelname)s]:%(name)s:%(message)s')
logger = logging.getLogger(__name__)

@dataclass
class FormResponse:
    """Form response data structure"""
    id: str
    form_id: str
    answers: Dict[str, Any]
    submitted_at: datetime
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None

@dataclass
class PublishedForm:
    """Published form data structure"""
    id: str
    title: str
    description: str
    questions: List[Dict[str, Any]]
    share_url: str
    created_at: datetime
    published_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    is_active: bool = True
    settings: Optional[Dict[str, Any]] = None

class FormPublisher:
    """Handles form publishing using watsonx Orchestrate"""
    
    def __init__(self, api_key: str = None, project_id: str = None):
        self.api_key = api_key or os.getenv('IBM_WATSONX_API_KEY')
        self.project_id = project_id or os.getenv('IBM_WATSONX_PROJECT_ID')
        self.orchestrate_client = None
        self.published_forms: Dict[str, PublishedForm] = {}
        self.form_responses: Dict[str, List[FormResponse]] = {}
        
        # Initialize watsonx Orchestrate
        self._init_orchestrate()
    
    def _init_orchestrate(self):
        """Initialize watsonx Orchestrate client"""
        try:
            if self.api_key and self.project_id:
                # Initialize watsonx Orchestrate client
                self.orchestrate_client = WatsonxOrchestrate(
                    api_key=self.api_key,
                    project_id=self.project_id
                )
                logger.info("✅ watsonx Orchestrate client initialized")
            else:
                logger.warning("⚠️ watsonx Orchestrate credentials not found, using mock mode")
        except Exception as e:
            logger.error(f"❌ Failed to initialize watsonx Orchestrate: {e}")
    
    async def publish_form(self, form_data: Dict[str, Any]) -> PublishedForm:
        """Publish a form using watsonx Orchestrate workflows"""
        try:
            form_id = str(uuid.uuid4())
            # Use environment variable for base URL, fallback to localhost for development
            base_url = os.getenv('BASE_URL', 'http://localhost:8000')
            share_url = f"{base_url}/form/{form_id}"
            
            published_form = PublishedForm(
                id=form_id,
                title=form_data.get('title', 'Untitled Form'),
                description=form_data.get('description', ''),
                questions=form_data.get('questions', []),
                share_url=share_url,
                created_at=datetime.now(),
                published_at=datetime.now(),
                expires_at=datetime.now() + timedelta(days=30),  # Default 30 days
                settings={
                    'collect_email': True,
                    'require_login': False,
                    'allow_multiple_responses': True,
                    'send_confirmation': True
                }
            )
            
            self.published_forms[form_id] = published_form
            self.form_responses[form_id] = []
            
            # Use watsonx Orchestrate to automate publishing workflow
            if self.orchestrate_client:
                await self._orchestrate_publishing_workflow(published_form)
            
            logger.info(f"📝 Form published successfully: {form_id}")
            return published_form
            
        except Exception as e:
            logger.error(f"❌ Failed to publish form: {e}")
            raise
    
    async def _orchestrate_publishing_workflow(self, form: PublishedForm):
        """Use watsonx Orchestrate to automate the publishing workflow"""
        try:
            # Create a workflow for form publishing
            workflow_steps = [
                {
                    "name": "validate_form",
                    "description": "Validate form structure and content",
                    "input": {"form_data": asdict(form)},
                    "skill": "form_validation"
                },
                {
                    "name": "generate_share_links",
                    "description": "Generate shareable links for different platforms",
                    "input": {"form_id": form.id, "title": form.title},
                    "skill": "link_generation"
                },
                {
                    "name": "setup_analytics",
                    "description": "Initialize analytics tracking for the form",
                    "input": {"form_id": form.id},
                    "skill": "analytics_setup"
                },
                {
                    "name": "send_notifications",
                    "description": "Send notifications about form publication",
                    "input": {"form_id": form.id, "share_url": form.share_url},
                    "skill": "notification_service"
                }
            ]
            
            # Execute workflow using watsonx Orchestrate
            for step in workflow_steps:
                logger.info(f"🔄 Executing workflow step: {step['name']}")
                # In a real implementation, this would use the actual orchestrate API
                await asyncio.sleep(0.1)  # Simulate processing time
            
            logger.info(f"✅ Publishing workflow completed for form {form.id}")
            
        except Exception as e:
            logger.error(f"❌ Orchestrate workflow failed: {e}")
    
    async def collect_response(self, form_id: str, response_data: Dict[str, Any]) -> FormResponse:
        """Collect a form response and trigger automated workflows"""
        try:
            if form_id not in self.published_forms:
                raise ValueError(f"Form {form_id} not found")
            
            response = FormResponse(
                id=str(uuid.uuid4()),
                form_id=form_id,
                answers=response_data.get('answers', {}),
                submitted_at=datetime.now(),
                ip_address=response_data.get('ip_address'),
                user_agent=response_data.get('user_agent'),
                metadata=response_data.get('metadata', {})
            )
            
            self.form_responses[form_id].append(response)
            
            # Trigger watsonx Orchestrate workflow for response processing
            if self.orchestrate_client:
                await self._orchestrate_response_workflow(response)
            
            logger.info(f"📊 Response collected for form {form_id}: {response.id}")
            return response
            
        except Exception as e:
            logger.error(f"❌ Failed to collect response: {e}")
            raise
    
    async def _orchestrate_response_workflow(self, response: FormResponse):
        """Use watsonx Orchestrate to automate response processing"""
        try:
            form = self.published_forms[response.form_id]
            
            workflow_steps = [
                {
                    "name": "validate_response",
                    "description": "Validate and sanitize response data",
                    "input": {"response": asdict(response)},
                    "skill": "response_validation"
                },
                {
                    "name": "analyze_sentiment",
                    "description": "Analyze sentiment of text responses",
                    "input": {"answers": response.answers},
                    "skill": "sentiment_analysis"
                },
                {
                    "name": "update_analytics",
                    "description": "Update real-time analytics",
                    "input": {"form_id": response.form_id, "response_id": response.id},
                    "skill": "analytics_update"
                },
                {
                    "name": "send_confirmations",
                    "description": "Send confirmation emails and notifications",
                    "input": {"response": asdict(response), "form": asdict(form)},
                    "skill": "confirmation_service"
                },
                {
                    "name": "trigger_integrations",
                    "description": "Trigger third-party integrations (CRM, Slack, etc.)",
                    "input": {"response": asdict(response)},
                    "skill": "integration_service"
                }
            ]
            
            # Execute workflow
            for step in workflow_steps:
                logger.info(f"🔄 Processing response step: {step['name']}")
                await asyncio.sleep(0.1)  # Simulate processing
            
            logger.info(f"✅ Response processing workflow completed for {response.id}")
            
        except Exception as e:
            logger.error(f"❌ Response workflow failed: {e}")
    
    def get_form_analytics(self, form_id: str) -> Dict[str, Any]:
        """Get real-time analytics for a form"""
        if form_id not in self.published_forms:
            raise ValueError(f"Form {form_id} not found")
        
        responses = self.form_responses.get(form_id, [])
        
        analytics = {
            "form_id": form_id,
            "total_responses": len(responses),
            "response_rate": self._calculate_response_rate(form_id),
            "completion_rate": self._calculate_completion_rate(form_id),
            "average_time": self._calculate_average_completion_time(form_id),
            "recent_responses": len([r for r in responses if r.submitted_at > datetime.now() - timedelta(hours=24)]),
            "top_answers": self._get_top_answers(form_id),
            "geographic_distribution": self._get_geographic_data(form_id),
            "device_breakdown": self._get_device_breakdown(form_id),
            "submission_timeline": self._get_submission_timeline(form_id)
        }
        
        return analytics
    
    def _calculate_response_rate(self, form_id: str) -> float:
        """Calculate response rate (mock implementation)"""
        # In real implementation, this would calculate based on views vs responses
        return 0.75  # 75% response rate
    
    def _calculate_completion_rate(self, form_id: str) -> float:
        """Calculate completion rate"""
        responses = self.form_responses.get(form_id, [])
        if not responses:
            return 0.0
        
        form = self.published_forms[form_id]
        total_questions = len(form.questions)
        
        completed_responses = 0
        for response in responses:
            answered_questions = len([a for a in response.answers.values() if a])
            if answered_questions >= total_questions * 0.8:  # 80% completion threshold
                completed_responses += 1
        
        return completed_responses / len(responses) if responses else 0.0
    
    def _calculate_average_completion_time(self, form_id: str) -> str:
        """Calculate average completion time (mock)"""
        return "2m 34s"
    
    def _get_top_answers(self, form_id: str) -> Dict[str, Any]:
        """Get most common answers"""
        # Mock implementation
        return {
            "satisfaction": {"Excellent": 45, "Good": 32, "Average": 18, "Poor": 5},
            "recommendation": {"Very Likely": 67, "Likely": 23, "Unlikely": 10}
        }
    
    def _get_geographic_data(self, form_id: str) -> Dict[str, int]:
        """Get geographic distribution (mock)"""
        return {
            "United States": 45,
            "Canada": 23,
            "United Kingdom": 15,
            "Australia": 10,
            "Other": 7
        }
    
    def _get_device_breakdown(self, form_id: str) -> Dict[str, int]:
        """Get device/platform breakdown (mock)"""
        return {
            "Desktop": 55,
            "Mobile": 35,
            "Tablet": 10
        }
    
    def _get_submission_timeline(self, form_id: str) -> List[Dict[str, Any]]:
        """Get submission timeline for the last 7 days"""
        # Mock data for timeline chart
        timeline = []
        for i in range(7):
            date = datetime.now() - timedelta(days=i)
            timeline.append({
                "date": date.strftime("%Y-%m-%d"),
                "submissions": max(0, 25 - (i * 3) + (i % 3 * 5))  # Mock declining pattern
            })
        return list(reversed(timeline))

class OrchestrationAPI:
    """Flask-like API interface for form publishing and response collection"""
    
    def __init__(self):
        self.publisher = FormPublisher()
    
    async def publish_form_endpoint(self, form_data: Dict[str, Any]) -> Dict[str, Any]:
        """API endpoint for publishing forms"""
        try:
            published_form = await self.publisher.publish_form(form_data)
            return {
                "success": True,
                "form_id": published_form.id,
                "share_url": published_form.share_url,
                "published_at": published_form.published_at.isoformat(),
                "expires_at": published_form.expires_at.isoformat() if published_form.expires_at else None
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }
    
    async def submit_response_endpoint(self, form_id: str, response_data: Dict[str, Any]) -> Dict[str, Any]:
        """API endpoint for submitting responses"""
        try:
            response = await self.publisher.collect_response(form_id, response_data)
            return {
                "success": True,
                "response_id": response.id,
                "submitted_at": response.submitted_at.isoformat(),
                "message": "Response submitted successfully"
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }
    
    def get_analytics_endpoint(self, form_id: str) -> Dict[str, Any]:
        """API endpoint for getting form analytics"""
        try:
            analytics = self.publisher.get_form_analytics(form_id)
            return {
                "success": True,
                "analytics": analytics
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }
    
    def get_responses_endpoint(self, form_id: str) -> Dict[str, Any]:
        """API endpoint for getting form responses"""
        try:
            if form_id not in self.publisher.published_forms:
                raise ValueError(f"Form {form_id} not found")
            
            responses = self.publisher.form_responses.get(form_id, [])
            return {
                "success": True,
                "responses": [asdict(r) for r in responses],
                "total": len(responses)
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }

# Global orchestration API instance
orchestration_api = OrchestrationAPI()

async def main():
    """Test the orchestration service"""
    logger.info("🚀 Testing IBM watsonx Orchestrate Form Publishing Service")
    
    # Test form publishing
    test_form = {
        "title": "Customer Feedback Survey",
        "description": "Help us improve our service",
        "questions": [
            {
                "id": "satisfaction",
                "type": "radio",
                "label": "How satisfied are you with our service?",
                "options": ["Excellent", "Good", "Average", "Poor"],
                "required": True
            },
            {
                "id": "comments",
                "type": "textarea",
                "label": "Additional comments",
                "required": False
            }
        ]
    }
    
    # Publish form
    result = await orchestration_api.publish_form_endpoint(test_form)
    logger.info(f"📝 Publish result: {result}")
    
    if result["success"]:
        form_id = result["form_id"]
        
        # Submit test response
        test_response = {
            "answers": {
                "satisfaction": "Excellent",
                "comments": "Great service, very satisfied!"
            },
            "ip_address": "192.168.1.1",
            "user_agent": "Mozilla/5.0...",
            "metadata": {"source": "web", "campaign": "email2024"}
        }
        
        response_result = await orchestration_api.submit_response_endpoint(form_id, test_response)
        logger.info(f"📊 Response result: {response_result}")
        
        # Get analytics
        analytics = orchestration_api.get_analytics_endpoint(form_id)
        logger.info(f"📈 Analytics: {analytics}")

if __name__ == "__main__":
    asyncio.run(main())
