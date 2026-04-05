pipeline {
  agent any

  environment {
    GCP_PROJECT_ID = credentials('gcp-project-id')
    GAR_LOCATION = credentials('gar-location')
    GAR_REPOSITORY = credentials('gar-repository')
    GKE_CLUSTER_NAME = credentials('gke-cluster-name')
    GKE_REGION = credentials('gke-region')
    BACKEND_IMAGE_NAME = 'resumelift-backend'
    FRONTEND_IMAGE_NAME = 'resumelift-frontend'
  }

  stages {
    stage('Backend Test') {
      agent { docker { image 'python:3.11' } }
      steps {
        sh 'pip install uv'
        sh 'uv pip install --system -r backend/requirements.txt'
        sh 'uv pip install --system pytest httpx'
        sh 'pytest backend/tests'
        sh 'python -m compileall backend/app backend/tests'
      }
    }

    stage('Frontend Build') {
      agent { docker { image 'node:20' } }
      steps {
        dir('frontend') {
          sh 'npm ci'
          sh 'NEXTAUTH_SECRET=jenkins-ci-secret NEXTAUTH_URL=http://localhost:3000 BACKEND_API_URL=http://127.0.0.1:8000/api/v1 NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1 npm run build'
        }
      }
    }

    stage('Build and Push Images') {
      steps {
        withCredentials([file(credentialsId: 'gcp-service-account-json', variable: 'GOOGLE_APPLICATION_CREDENTIALS')]) {
          sh 'gcloud auth activate-service-account --key-file=$GOOGLE_APPLICATION_CREDENTIALS'
          sh 'gcloud config set project $GCP_PROJECT_ID'
          sh 'gcloud auth configure-docker ${GAR_LOCATION}-docker.pkg.dev --quiet'
          sh '''
            BACKEND_IMAGE_URI=${GAR_LOCATION}-docker.pkg.dev/${GCP_PROJECT_ID}/${GAR_REPOSITORY}/${BACKEND_IMAGE_NAME}:${BUILD_NUMBER}
            FRONTEND_IMAGE_URI=${GAR_LOCATION}-docker.pkg.dev/${GCP_PROJECT_ID}/${GAR_REPOSITORY}/${FRONTEND_IMAGE_NAME}:${BUILD_NUMBER}
            docker build -t $BACKEND_IMAGE_URI .
            docker build -f frontend/Dockerfile -t $FRONTEND_IMAGE_URI .
            docker push $BACKEND_IMAGE_URI
            docker push $FRONTEND_IMAGE_URI
          '''
        }
      }
    }

    stage('Deploy to GKE') {
      when {
        branch 'main'
      }
      steps {
        withCredentials([
          file(credentialsId: 'gcp-service-account-json', variable: 'GOOGLE_APPLICATION_CREDENTIALS'),
          string(credentialsId: 'jwt-secret-key', variable: 'JWT_SECRET_KEY'),
          string(credentialsId: 'nextauth-secret', variable: 'NEXTAUTH_SECRET'),
          string(credentialsId: 'google-api-key', variable: 'GOOGLE_API_KEY'),
          string(credentialsId: 'google-generative-ai-api-key', variable: 'GOOGLE_GENERATIVE_AI_API_KEY'),
          string(credentialsId: 'google-client-id', variable: 'GOOGLE_CLIENT_ID'),
          string(credentialsId: 'google-client-secret', variable: 'GOOGLE_CLIENT_SECRET'),
          string(credentialsId: 'stripe-secret-key', variable: 'STRIPE_SECRET_KEY'),
          string(credentialsId: 'stripe-webhook-secret', variable: 'STRIPE_WEBHOOK_SECRET'),
          string(credentialsId: 'stripe-pro-price-id', variable: 'STRIPE_PRO_PRICE_ID'),
          string(credentialsId: 'stripe-premium-price-id', variable: 'STRIPE_PREMIUM_PRICE_ID')
        ]) {
          sh 'gcloud auth activate-service-account --key-file=$GOOGLE_APPLICATION_CREDENTIALS'
          sh 'gcloud config set project $GCP_PROJECT_ID'
          sh 'gcloud container clusters get-credentials $GKE_CLUSTER_NAME --region $GKE_REGION'
          sh 'kubectl apply -f k8s/namespace.yaml'
          sh '''
            kubectl create secret generic resumelift-secrets \
              --namespace resumelift \
              --from-literal=JWT_SECRET_KEY=$JWT_SECRET_KEY \
              --from-literal=NEXTAUTH_SECRET=$NEXTAUTH_SECRET \
              --from-literal=GOOGLE_API_KEY=$GOOGLE_API_KEY \
              --from-literal=GOOGLE_GENERATIVE_AI_API_KEY=$GOOGLE_GENERATIVE_AI_API_KEY \
              --from-literal=GOOGLE_CLIENT_ID=$GOOGLE_CLIENT_ID \
              --from-literal=GOOGLE_CLIENT_SECRET=$GOOGLE_CLIENT_SECRET \
              --from-literal=STRIPE_SECRET_KEY=$STRIPE_SECRET_KEY \
              --from-literal=STRIPE_WEBHOOK_SECRET=$STRIPE_WEBHOOK_SECRET \
              --from-literal=STRIPE_PRO_PRICE_ID=$STRIPE_PRO_PRICE_ID \
              --from-literal=STRIPE_PREMIUM_PRICE_ID=$STRIPE_PREMIUM_PRICE_ID \
              --dry-run=client -o yaml | kubectl apply -f -
          '''
          sh 'kubectl apply -f k8s/configmap.yaml'
          sh 'kubectl apply -f k8s/backend-deployment.yaml'
          sh 'kubectl apply -f k8s/backend-service.yaml'
          sh 'kubectl apply -f k8s/frontend-deployment.yaml'
          sh 'kubectl apply -f k8s/frontend-service.yaml'
          sh 'kubectl apply -f k8s/ingress.yaml'
          sh '''
            kubectl set image deployment/resumelift-backend resumelift-backend=${GAR_LOCATION}-docker.pkg.dev/${GCP_PROJECT_ID}/${GAR_REPOSITORY}/${BACKEND_IMAGE_NAME}:${BUILD_NUMBER} -n resumelift
            kubectl set image deployment/resumelift-frontend resumelift-frontend=${GAR_LOCATION}-docker.pkg.dev/${GCP_PROJECT_ID}/${GAR_REPOSITORY}/${FRONTEND_IMAGE_NAME}:${BUILD_NUMBER} -n resumelift
            kubectl rollout status deployment/resumelift-backend -n resumelift
            kubectl rollout status deployment/resumelift-frontend -n resumelift
          '''
        }
      }
    }
  }
}
