# Health check views for Docker containers
from django.http import JsonResponse
from django.db import connection
from django.core.cache import cache
import logging

logger = logging.getLogger(__name__)

def health_check(request):
    """
    Health check endpoint for Docker containers and load balancers.
    Returns 200 if all systems are operational.
    """
    health_status = {
        'status': 'healthy',
        'database': 'unknown',
        'cache': 'unknown',
        'timestamp': None
    }
    
    status_code = 200
    
    try:
        # Check database connection
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            health_status['database'] = 'healthy'
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        health_status['database'] = 'unhealthy'
        health_status['status'] = 'unhealthy'
        status_code = 503
    
    try:
        # Check cache connection (if Redis is configured)
        cache.set('health_check', 'ok', 30)
        if cache.get('health_check') == 'ok':
            health_status['cache'] = 'healthy'
        else:
            health_status['cache'] = 'unhealthy'
    except Exception as e:
        logger.warning(f"Cache health check failed: {e}")
        health_status['cache'] = 'unavailable'
    
    # Add timestamp
    from django.utils import timezone
    health_status['timestamp'] = timezone.now().isoformat()
    
    return JsonResponse(health_status, status=status_code)