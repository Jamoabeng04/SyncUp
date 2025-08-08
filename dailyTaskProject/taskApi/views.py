from django.shortcuts import render
from django.contrib.auth import authenticate
from rest_framework.decorators import api_view, renderer_classes,permission_classes
from rest_framework.permissions import IsAuthenticated
from django.views.decorators.csrf import csrf_exempt
from rest_framework.response import Response
from rest_framework.renderers import JSONRenderer
from rest_framework import status
from rest_framework.authtoken.models import Token
from django.utils import timezone
from datetime import datetime
from django.shortcuts import get_object_or_404
from django.db.models import Count, Q
from .models import *
from .serializers import *
from .tasks import schedule_task_notification,schedule_reminder_notification


# Create your views here.
@csrf_exempt
@api_view(['POST'])
def register(request):
    data = request.data 
    print("\nRegistration Data:", data)
    
    # Clean data
    firstname = data.get('firstname', '').strip().capitalize()
    lastname = data.get('lastname', '').strip().capitalize()
    username = data.get('username', '').strip()  # Removed capitalize() to preserve case
    email = data.get('email', '').strip().lower()  # Email should be lowercase
    password = data.get('password', '').strip()
    phone_number = data.get('phone_number', '').strip()
    role = data.get('role', 'user').strip().lower()  # Default to 'user' if not provided
    profile_picture = request.FILES.get('profile_picture')

    # Validation
    if not all([firstname, lastname, username, email, password, phone_number,]):
        return Response(
            {"error": "All fields are required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if User.objects.filter(username=username).exists():
        return Response(
            {'error': 'Username already taken'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if User.objects.filter(email=email).exists():
        return Response(
            {'error': 'Email already registered'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        # Create user
        new_user = User.objects.create_user(
            first_name=firstname,
            last_name=lastname,
            username=username,
            email=email,
            password=password,
            phone_number=phone_number,
            role=role,
            profile_picture = profile_picture
        )

        # Authenticate and generate token
        user = authenticate(username=username, password=password)
        if user:
            token, _ = Token.objects.get_or_create(user=user)
            return Response({
                'message': 'User created successfully',
                'token': token.key,  # Return only the token key (string)
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'phone_number': user.phone_number,
                    'role': user.role,
                    'firstname': user.first_name,
                    'lastname': user.last_name,
                    'profile_image':user.profile_image
                }
            }, status=status.HTTP_201_CREATED)

    except Exception as e:
        print(f"Registration error: {str(e)}")
        return Response({
            'error': 'Registration failed',
            'details': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['POST'])
def login(request):
    data = request.data 
    username = str(request.data.get('username', '')).strip().capitalize()
    password = data.get('password', '').strip()

    if not  all([username,password]):
        return Response(
            {"error": "All fields must be entered"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    if not User.objects.filter(username=username).exists():
        return Response({
            'error': 'There is no account with this name'
        },status=status.HTTP_400_BAD_REQUEST)
    
    user = authenticate(username = username, password=password)
    
    if not user:
        return Response(
            {'error': 'Invalid username or password'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        if user:
            token, created = Token.objects.get_or_create(user=user)
            print(f"{user}:{token}")
        
            return Response({
                'message': 'Login was successful',
                'token': token.key,
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'phone_number': user.phone_number,
                    'role': user.role,
                }
            }, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({
            'error': 'Login failed.',
            'reason':str(e)
        },status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    


@api_view(['GET'])
@renderer_classes([JSONRenderer])
def userProfile(request, pk):
    try:
        # Get user with annotated counts
        user = get_object_or_404(
            User.objects.annotate(
                total_tasks=Count('tasks'),
                completed_tasks=Count('tasks', filter=Q(tasks__status='completed')),
                communities=Count('community_memberships' )
            ),
            id=pk
        )
        
        # Prepare response data
        data = {
            'username': user.username,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'email': user.email,
            'phone_number': user.phone_number,
            'stats': {
                'total_tasks': user.total_tasks,
                'completed_tasks': user.completed_tasks,
                'communities': user.communities,
            },
            'joined_at': user.date_joined.strftime('%Y-%m-%d %H:%M:%S'),
            'last_login': user.last_login.strftime('%Y-%m-%d %H:%M:%S') if user.last_login else None,
        }
        
        # Add profile picture if exists
        if hasattr(user, 'profile') and user.profile.picture:
            data['profile_picture'] = request.build_absolute_uri(user.profile.picture.url)
        
        return Response(data)
        
    except Exception as e:
        print(str(e))
        return Response(
            {'error': str(e)},
            status=500 if not isinstance(e, User.DoesNotExist) else 404
        )


    

@api_view(['GET'])
@renderer_classes([JSONRenderer])
def home(request):
    user = request.user
    
    all_tasks = user.tasks.order_by('-created_at')
    missed_tasks = all_tasks.filter(status='missed') [:5] # Filter missed tasks
    
    return Response({
        'username': user.username,
        'stats': {
            'total': all_tasks.count(),
            'missed': missed_tasks.count()
        },
        'tasks': TaskSerializer(all_tasks, many=True).data,
        'missed_tasks': TaskSerializer(missed_tasks, many=True).data  # Include filtered tasks
    })



@csrf_exempt
@api_view(['POST'])
def addTask(request):
    user = request.user
    data = request.data 
    print(data)
    title = data.get('title', '')
    description = data.get('description', '')
    startTime = data.get('startTime', '')
    endTime = data.get('endTime', '')
    date = data.get('date', '').strip()
    task_status = data.get('task_status', '')
    priority = data.get('priority','')

    if not  all([title,description,startTime,endTime,date,task_status,priority]):
        return Response(
            {"error": "All fields must be entered"},
            status=status.HTTP_400_BAD_REQUEST
        )
    try:
        task = Task.objects.create(user=user,source = 'user',created_by=user,title=title,description=description,startTime=startTime,
                                        endTime=endTime,date=date,status=task_status,priority=priority)

        task_start_datetime = datetime.combine(task.date,task.startTime)
        task_start_datetime = timezone.make_aware(task_start_datetime)
        schedule_task_notification.delay(task.id)  
       
        reminder_intervals = [3,30, 60]

        for minutes in reminder_intervals:
            reminder_time = task_start_datetime - timedelta(minutes=minutes)
        
        
            if reminder_time > timezone.now():
                reminder = Reminder.objects.create(task=task,time=reminder_time)
                schedule_reminder_notification.delay(reminder.id)
                print(f"Created {minutes}-min reminder for task {task.id} at {reminder_time}")
            else:
                print(f"Skipping {minutes}-min reminder (would be in the past)")
        
        
        
        serializer = TaskSerializer(task)
        return Response({
                'message': 'Task added successfully',
                'task': {
                    'id': task.id,
                    'title': task.title,
                }
            },status=status.HTTP_201_CREATED)
    except Exception as e:
        print(str(e))
        return Response({
            'error': 'Task Addition Failed',
            'reason':str(e)
        },status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def createReminder(request, pk):
    print(request.data)
    try:
        task = get_object_or_404(Task, id=pk)
        if task.user != request.user:
            print('Permission denied - user mismatch')
            return Response(
                {"error": "You don't have permission to create reminders for this task"},
                status=status.HTTP_403_FORBIDDEN
            )

        date_str = request.data.get('date')
        time_str = request.data.get('time')
        
        if not date_str or not time_str:
            print('Missing date or time')
            return Response(
                {"error": "Both date and time are required"},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        try:
            reminder_datetime = datetime.strptime(f"{date_str} {time_str}", "%Y-%m-%d %H:%M:%S")
            reminder_datetime = timezone.make_aware(reminder_datetime)
        except ValueError as e:
            print(f'Invalid format: {str(e)}')
            return Response(
                {"error": "Invalid date or time format"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if reminder is after task start time
        if task.startTime:
                task_start_datetime = datetime.combine(
                    task.date, 
                    task.startTime
                )
                task_start_datetime = timezone.make_aware(task_start_datetime)
                
                if reminder_datetime > task_start_datetime:
                    return Response(
                        {"error": "Reminder cannot be after the task start time"},
                        status=status.HTTP_400_BAD_REQUEST
                    )

        # Create the reminder
        reminder = Reminder.objects.create(
            task=task,
            time=reminder_datetime
        )

        schedule_reminder_notification.delay(reminder.id) 

        return Response(ReminderSerializer(reminder).data, status=status.HTTP_201_CREATED)

    except Exception as e:
        print(f'Unexpected error: {str(e)}')
        return Response(
            {"error": "Internal server error"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )








@api_view(['POST'])
@permission_classes([IsAuthenticated])
def register_device(request):
    print("\n=== Incoming Request ===")
    print("Headers:", request.headers)
    print("Data:", request.data)
    print("User:", request.user)
    
    token = request.data.get('expo_push_token')
    if not token:
        print("Error: Missing token")
        return Response({"error": "Expo push token required"}, status=400)
    
    try:
        device = None  # Initialize device variable
        
        # First check if token exists for any user
        existing_device = UserDevice.objects.filter(expo_push_token=token).first()
        
        if existing_device:
            # If token belongs to current user, just update
            if existing_device.user == request.user:
                existing_device.device_type = request.data.get('device_type', '')
                existing_device.os_version = request.data.get('os_version', '')
                existing_device.notifications_enabled = True
                existing_device.save()
                device = existing_device
                print(f"Updated existing device: {device.id}")
            else:
                # If token belongs to another user, delete it first
                existing_device.delete()
                print(f"Removed token from user {existing_device.user.id}")
                # Then create new device for current user
                device = UserDevice.objects.create(
                    user=request.user,
                    expo_push_token=token,
                    device_type=request.data.get('device_type', ''),
                    os_version=request.data.get('os_version', ''),
                    notifications_enabled=True
                )
                print(f"Created new device: {device.id}")
        else:
            # Create new device if token doesn't exist
            device = UserDevice.objects.create(
                user=request.user,
                expo_push_token=token,
                device_type=request.data.get('device_type', ''),
                os_version=request.data.get('os_version', ''),
                notifications_enabled=True
            )
            print(f"Created new device: {device.id}")
        
        # Ensure device was created/updated
        if not device:
            raise ValueError("Device registration failed")
        
        # Schedule notifications
        from .tasks import schedule_notifications_for_user
        schedule_notifications_for_user.delay(request.user.id)
        print("Scheduled notifications for user")
        
        return Response(UserDeviceSerializer(device).data, status=201)
        
    except Exception as e:
        print("Error:", str(e))
        return Response(
            {"error": "Device registration failed. Please try again."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
@renderer_classes([JSONRenderer])
def tasklist(request):
    user = request.user
    tasks = Task.objects.filter(user=user).select_related('category').order_by('-created_at')
    serializer = TaskSerializer(tasks, many=True)
    return Response({
        'count': tasks.count(), 
        'results': serializer.data
    })


@api_view(['GET'])
@renderer_classes([JSONRenderer])
def taskDetails(request, pk):
    try:
        task = Task.objects.prefetch_related('reminders').get(id=pk) 
        serializer = TaskSerializer(task)
        return Response(serializer.data)
    except Task.DoesNotExist:
        return Response(
            {"error": f"Task with id {pk} does not exist"},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@renderer_classes([JSONRenderer])
def categorylist(request):
    user = request.user
    categories = Category.objects.filter(user=user).order_by('-created_at')
    serializer = CategorySerializer(categories, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@renderer_classes([JSONRenderer])
def categoryDetails(request, pk):
    try:
        user = request.user
        category = Category.objects.get(id=pk)
        tasks = Task.objects.filter(user=user, category=category).order_by('-created_at')
        serializer = TaskSerializer(tasks, many=True)
        return Response(
            {
            'category': category.name,  
            'results': serializer.data,
            'count':tasks.count()
            }
        )
    except Category.DoesNotExist:
        return Response(
            {"error": f"Category with id {pk} does not exist"},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        print(str(e))
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )



@csrf_exempt
@api_view(['POST'])
def addCategory(request):
    user = request.user
    data = request.data 
    print(data)
    name = data.get('name', '')
    color = data.get('color', '')

    if not  all([name,color]):
        return Response(
            {"error": "All fields must be entered"},
            status=status.HTTP_400_BAD_REQUEST
        )
    try:
        category = Category.objects.create(user=user,name=name,color=color)

        
        return Response({
                'message': 'Task added successfully',
                'task': {
                    'id': category.id,
                    'title': category.name,
                }
            },status=status.HTTP_201_CREATED)
    except Exception as e:
        print(str(e))
        return Response({
            'error': 'Category Addition Failed',
            'reason':str(e)
        },status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    



@api_view(['POST'])
def catTask(request, pk): #categorize tasks
    try:
        # Get the category
        category = get_object_or_404(Category, id=pk)
        
        # Get task IDs from request
        task_ids = request.data.get('task_ids', [])
        
        if not task_ids:
            return Response(
                {"error": "No task IDs provided"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Get all tasks that exist and belong to the user
        tasks = Task.objects.filter(
            id__in=task_ids,
            user=request.user  # Ensure user owns these tasks
        )
        
        # Update category for all selected tasks
        updated_count = tasks.update(category=category)
        
        return Response({
            "message": f"Successfully added {updated_count} tasks to category",
            "category": category.name,
            "added_count": updated_count
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    
@api_view(['POST'])
def startTask(request, pk):
    task = get_object_or_404(Task, id=pk, user=request.user)
    try:
        if task.status != 'completed':  # Don't allow restarting completed tasks
            task.status = 'in-progress'
            task.started_at = timezone.now()
            task.save()
            return Response({
                "message": f"Task started"
            }, status=status.HTTP_200_OK)
    except Exception as e:
        print( str(e))
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['POST'])
def completeTask(request, pk):
    try:
        task = get_object_or_404(Task, id=pk, user=request.user)
        task.status = 'completed'
        task.completed_at = timezone.now()
        task.save()
        return Response({
                "message": f"Task Completed"
            }, status=status.HTTP_200_OK)
    except Exception as e:
        print( str(e))
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )



@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def deleteTask(request, pk):
    try:
        task = Task.objects.get(pk=pk, user=request.user)
        task.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    except Task.DoesNotExist:
        return Response(
            {"error": "Task not found or not owned by user"},
            status=status.HTTP_404_NOT_FOUND
        )