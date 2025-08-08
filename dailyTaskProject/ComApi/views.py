from django.shortcuts import render
from django.contrib.auth import authenticate
from rest_framework.decorators import api_view, renderer_classes,permission_classes
from rest_framework.permissions import IsAuthenticated
from django.views.decorators.csrf import csrf_exempt
from rest_framework.response import Response
from django.db import transaction
from rest_framework.renderers import JSONRenderer
from rest_framework import status
from rest_framework.authtoken.models import Token
from django.utils import timezone
from datetime import datetime
from django.shortcuts import get_object_or_404
from .models import *
from taskApi.models import Task
from .serializers import *
from taskApi.serializers import TaskSerializer


@csrf_exempt
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def createCom(request):
    data = request.data
    print(data)
    user = request.user

    name = data.get('name', '')
    description = data.get('description', '')
    banner_image = data.get('banner_image', '')
    profile_image = data.get('banner_image', '')
    category = data.get('category', '')
    website = data.get('website', '')
    rules = data.get('rules','')
    location = data.get('location','')

    if not all([name,description,banner_image,category,rules,location]):
        print('all fields required')
        return Response(
            {"error": "All fields must be entered"},
            status=status.HTTP_400_BAD_REQUEST
        )
    try:
        community = Community.objects.create(creator = user,name = name,description=description,banner_image=banner_image,profile_image = profile_image,category=category,website=website,location=location,rules=rules)
        member = CommunityMember.objects.create(user = user, community = community,role='Admin')
        serializer = CommunitySerializer(community)
        return Response({
                'message': 'community added successfully',
                'task': {
                    'id': community.id,
                    'name': community.name,
                }
            },status=status.HTTP_201_CREATED)
    except Exception as e:
        print(str(e))
        return Response({
            'error': 'Task Addition Failed',
            'reason':str(e)
        },status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def joinCom(request):
    data = request.data
    print(data)
    user = request.user

    if not all([request.data.get('community_id')]):
        return Response(
            {"error": "Community id required"},
            status=status.HTTP_400_BAD_REQUEST
        )
    id = request.data.get('community_id')
    try:
        community = Community.objects.get(id=id)
        member = CommunityMember.objects.create(user = user,community = community,role='Member')
        return Response(
            {
                "success": True,
                "message": "Successfully joined community",
                "community_id": community.id,
                "community_name": community.name
            },
            status=status.HTTP_201_CREATED
        )
    except Community.DoesNotExist:
        return Response(
            {"error": "Community not found"},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )




@api_view(['GET'])
@renderer_classes([JSONRenderer])
def allcom(request):
    user = request.user
    allcoms = Community.objects.all()
    user_communities = Community.objects.filter(members__user=user)
    communities = allcoms.exclude(id__in=user_communities.values('id'))
    serializer = CommunitySerializer(communities, many=True)
    return Response({
        'count': communities.count(),
        'results': serializer.data
    })


@api_view(['GET'])
@renderer_classes([JSONRenderer])
def comlist(request):
    user = request.user
    # Get communities where the user is a member
    user_communities = Community.objects.filter(members__user=user)
    serializer = CommunitySerializer(user_communities, many=True)
    return Response({
        'count': user_communities.count(),
        'results': serializer.data
    })



@api_view(['GET'])
@renderer_classes([JSONRenderer])
def comDetails(request, pk):
    try:
        community = Community.objects.prefetch_related('posts','tasks', 'members' ,queryset=Task.objects.distinct()).get(id=pk)
        serializer = CommunityDetailSerializer(community)
        return Response(serializer.data)
    except Community.DoesNotExist:
        return Response(
            {"error": f"Community with id {pk} does not exist"},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@renderer_classes([JSONRenderer])
def comPosts(request, pk):
    try:
        community = Community.objects.get(id=pk)
        posts = Post.objects.filter(community = community)
        is_member = community.members.filter(id=request.user.id).exists()
        return Response({
            'posts' : PostSerializer(posts, many=True).data,
            'com':CommunitySerializer(community).data,
            'is_member': is_member
        })
    except community.DoesNotExist:
        return Response(
            {"error": f"Community with id {pk} does not exist"},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@renderer_classes([JSONRenderer])
def comTasks(request, pk):
    try:
        community = Community.objects.get(id=pk)
        tasks = Task.objects.filter(communitytasks__community=community).order_by('-created_at')  # Reverse relation
        count = tasks.count()
        
        return Response({
            'results': TaskSerializer(tasks, many=True).data,  # Changed from 'results' to 'tasks'
            'count': count
        })
        
    except Community.DoesNotExist:
        return Response(
            {"error": f"Community with id {pk} does not exist"},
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
def addComPost(request):
    user = request.user
    data = request.data
    
    # Validate required fields
    if not all([data.get('topic'), data.get('content'), data.get('community_id')]):
        return Response(
            {"error": "Topic, content, and community ID are required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        # Check if community exists
        community = Community.objects.get(id=data['community_id'])
        
        # Verify user is a member of this community
        membership = CommunityMember.objects.filter(
            community=community,
            user=user
        ).first()
        
        if not membership:
            return Response(
                {"error": "You are not a member of this community"},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Check if user has permission to pin or make announcements
        can_pin = membership.role in ['admin', 'creator']
        if data.get('is_pinned') and not can_pin:
            return Response(
                {"error": "Only admins can pin posts"},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if data.get('is_announcement') and not can_pin:
            return Response(
                {"error": "Only admins can create announcements"},
                status=status.HTTP_403_FORBIDDEN
            )

        # Create the post
        post = Post.objects.create(
            community=community,
            author=user,
            topic=data['topic'],
            content=data['content'],
            is_pinned=data.get('is_pinned', False),
            is_announcement=data.get('is_announcement', False)
        )

        # Serialize the response
        serializer = PostSerializer(post)
        return Response({
            "message": "Post created successfully",
            "post": serializer.data
        }, status=status.HTTP_201_CREATED)

    except Community.DoesNotExist:
        return Response(
            {"error": "Community not found"},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@csrf_exempt
@api_view(['POST'])
def addComTask(request):
    user = request.user
    data = request.data
    print(data)
    # Required fields validation
    required_fields = ['title', 'description', 'startTime', 'endTime', 'date', 'community_id']
    if not all(data.get(field) for field in required_fields):
        return Response(
            {"error": f"Missing required fields: {required_fields}"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        community = Community.objects.get(id=data['community_id'])
        
        # Verify user is admin/creator of this community
        if not CommunityMember.objects.filter(community=community,user=user,role__in=['admin', 'creator']).exists():
            return Response(
                {"error": "Only community admins/creators can create tasks"},
                status=status.HTTP_403_FORBIDDEN
            )

        # Get all member USER instances except the creator
        members = User.objects.filter(
            community_memberships__community=community
        ).exclude(id=user.id)
        # Prepare tasks for bulk creation
        tasks = []
        for member in members:
            tasks.append(Task(
                user=member,  # Assign to member
                source='community',
                community=community,
                created_by=user,
                title=data['title'],
                description=data['description'],
                startTime=data['startTime'],
                endTime=data['endTime'],
                date=data['date'],
                status=data.get('status', 'pending'),
                priority=data.get('priority', 'medium'),
                category_id=data.get('category')
            ))

        # Bulk create with error handling
        created_tasks = Task.objects.bulk_create(tasks)
        
        # Schedule notifications if needed
        # for task in created_tasks:
        #     schedule_task_notification.delay(task.id)

        task = Task.objects.create(
            user = user, source = 'community', community= community,created_by=user,
            title=data['title'],description=data['description'], startTime=data['startTime'],
            endTime=data['endTime'],date=data['date'],status=data.get('status', 'pending'),
            priority=data.get('priority', 'medium'),category_id=data.get('category')
        )
        Community_Task.objects.create(
            task =task,community=community
        )

        return Response({
            'message': f'Task created for {len(created_tasks)} members',
            'task_count': len(created_tasks)
        }, status=status.HTTP_201_CREATED)

    except Community.DoesNotExist:
        return Response(
            {"error": "Community not found"},
            status=status.HTTP_404_NOT_FOUND
        )
    except ValidationError as e:
        return Response(
            {"error": "Validation error", "details": str(e)},
            status=status.HTTP_400_BAD_REQUEST
        )
    except Exception as e:
        print(f"Error creating community tasks: {str(e)}")
        return Response(
            {"error": "Task creation failed", "details": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    

@api_view(['GET'])
@permission_classes([IsAuthenticated])  
def communitychats(request, pk):
    try:
        # Get community or return 404
        community = get_object_or_404(Community, id=pk)
        
        
        # Optimized query with select_related and ordering
        chats = CommunityChat.objects.filter(
            community=community
        ).select_related('user').order_by('-sent_at')[:100]  # Limit to 100 most recent messages
        
        serializer = CommunityChatSerializer(chats, many=True)
        return Response(serializer.data)
    
    except Exception as e:
        return Response(
            {"detail": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])  # Add this decorator
@transaction.atomic
def sendcommunitychat(request, pk):
    try:
        # No need to manually check user - IsAuthenticated does this
        message_content = request.data.get('message', '').strip()
        # 1. Get community and verify membership
        community = get_object_or_404(Community, id=pk)
        if not CommunityMember.objects.filter(community_id=pk,user_id=request.user.id).exists():
            return Response(
                {"error": "Not a community member"},
                status=status.HTTP_403_FORBIDDEN
            )

        # 2. Message validation
        if not message_content:
            return Response(
                {"error": "Message cannot be empty"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if len(message_content) > 2000:
            return Response(
                {"error": "Message too long (max 2000 chars)"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 3. Create message
        message = CommunityChat.objects.create(
            user=request.user,
            community=community,
            message=message_content
        )

        # 4. Return response
        return Response({
            "id": message.id,
            "user": {
                "id": request.user.id,
                "username": request.user.username
            },
            "message": message.message,
            "sent_at": message.sent_at.isoformat(),
            "community": community.id
        }, status=status.HTTP_201_CREATED)

    except Exception as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    

    