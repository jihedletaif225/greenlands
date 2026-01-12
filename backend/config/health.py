# Enhanced health check views for Blue-Green deployment
from django.http import JsonResponse
from django.db import connection
from django.core.cache import cache
from django.conf import settings
import logging
import os
import sys
import psutil
import time

logger = logging.getLogger(__name__)

def health_check(request):
    """
    Comprehensive health check endpoint for Blue-Green deployment.
    Returns detailed health information for load balancer decisions.
    """
    start_time = time.time()
    
    health_status = {
        'status': 'healthy',
        'timestamp': None,
        'service': 'backend',
        'environment': os.getenv('DJANGO_ENVIRONMENT', 'unknown'),
        'version': os.getenv('BUILD_VERSION', '1.0.0'),
        'database': 'unknown',
        'cache': 'unknown',
        'system': {},
        'checks': {}
    }
    
    status_code = 200
    
    # Database health check
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            result = cursor.fetchone()
            if result and result[0] == 1:
                health_status['database'] = 'healthy'
                health_status['checks']['database'] = 'ok'
            else:
                health_status['database'] = 'unhealthy'
                health_status['checks']['database'] = 'failed'
                status_code = 503
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        health_status['database'] = 'unhealthy'
        health_status['checks']['database'] = 'failed'
        health_status['status'] = 'unhealthy'
        status_code = 503
    
    # Cache health check (optional - won't fail if cache is unavailable)
    try:
        cache_key = f'health_check_{int(time.time())}'
        cache.set(cache_key, 'ok', 30)
        if cache.get(cache_key) == 'ok':
            health_status['cache'] = 'healthy'
            health_status['checks']['cache'] = 'ok'
        else:
            health_status['cache'] = 'unhealthy'
            health_status['checks']['cache'] = 'failed'
    except Exception as e:
        logger.warning(f"Cache health check failed: {e}")
        health_status['cache'] = 'unavailable'
        health_status['checks']['cache'] = 'unavailable'
    
    # System health metrics
    try:
        # Memory usage
        memory = psutil.virtual_memory()
        health_status['system']['memory'] = {
            'used_mb': round(memory.used / 1024 / 1024, 2),
            'available_mb': round(memory.available / 1024 / 1024, 2),
            'percent': memory.percent
        }
        
        # CPU usage
        health_status['system']['cpu_percent'] = psutil.cpu_percent(interval=0.1)
        
        # Disk usage
        disk = psutil.disk_usage('/')
        health_status['system']['disk'] = {
            'used_gb': round(disk.used / 1024 / 1024 / 1024, 2),
            'free_gb': round(disk.free / 1024 / 1024 / 1024, 2),
            'percent': round((disk.used / disk.total) * 100, 2)
        }
        
        # Process info
        health_status['system']['uptime'] = time.time() - psutil.boot_time()
        
        # Check system health thresholds
        if memory.percent > 90:
            health_status['checks']['memory'] = 'critical'
            status_code = 503
        elif memory.percent > 80:
            health_status['checks']['memory'] = 'warning'
        else:
            health_status['checks']['memory'] = 'ok'
            
        if health_status['system']['disk']['percent'] > 90:
            health_status['checks']['disk'] = 'critical'
            status_code = 503
        elif health_status['system']['disk']['percent'] > 80:
            health_status['checks']['disk'] = 'warning'
        else:
            health_status['checks']['disk'] = 'ok'
            
    except Exception as e:
        logger.warning(f"System metrics collection failed: {e}")
        health_status['checks']['system'] = 'unavailable'
    
    # Response time calculation
    response_time = round((time.time() - start_time) * 1000, 2)  # ms
    health_status['response_time_ms'] = response_time
    
    # Overall health determination
    critical_checks = ['database']
    failed_critical = any(
        health_status['checks'].get(check) in ['failed', 'critical'] 
        for check in critical_checks
    )
    
    if failed_critical:
        health_status['status'] = 'unhealthy'
        status_code = 503
    elif any(check == 'warning' for check in health_status['checks'].values()):
        health_status['status'] = 'degraded'
        # Keep status_code as 200 for degraded but functional service
    
    # Add timestamp
    from django.utils import timezone
    health_status['timestamp'] = timezone.now().isoformat()
    
    # Add deployment-specific headers
    response = JsonResponse(health_status, status=status_code)
    response['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response['X-Health-Check'] = 'blue-green-deployment'
    response['X-Service-Environment'] = health_status['environment']
    response['X-Service-Version'] = health_status['version']
    
    return response