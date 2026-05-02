import React, { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Stage } from '@react-three/drei';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import Webcam from 'react-webcam';
import * as tf from '@tensorflow/tfjs';
import { FaceMesh } from '@mediapipe/face_mesh';
import { Button } from '@/components/ui/button';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useCurrentUser } from '@/hooks/useAuth';

// Lazy load 3D model component
const Model = React.lazy(() => Promise.resolve({
  default: ({ url }: { url: string }) => {
    const { scene } = useGLTF(url);
    return <primitive object={scene} dispose={null} />;
  }
}));

const DEFAULT_AVATAR_IMAGE = 'https://example.com/default-avatar.png';

interface AvatarFormData {
  name: string;
  style: string;
  gender: 'male' | 'female' | 'neutral';
  age: number;
  expression: string;
  description: string;
  userId?: number;
}

export default function AvatarStudio() {
  const { toast } = useToast();
  const { user } = useCurrentUser();
  const userId = user?.id;
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tab, setTab] = useState('create');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [model3dUrl, setModel3dUrl] = useState<string | null>(null);
  const [isFaceDetecting, setIsFaceDetecting] = useState(false);
  const [faceMeshInitialized, setFaceMeshInitialized] = useState(false);
  const [avatarForm, setAvatarForm] = useState<AvatarFormData>({
    name: '',
    style: 'realistic',
    gender: 'neutral',
    age: 30,
    expression: 'neutral',
    description: ''
  });
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [talkText, setTalkText] = useState('');
  const [selectedVoice, setSelectedVoice] = useState('');

  // Fetch user's avatars
  const { data: avatars, isLoading: isLoadingAvatars } = useQuery({
    queryKey: ['/api/avatars/user', userId],
    queryFn: () =>
      apiRequest('GET', `/api/avatars/user/${userId}`).then((res) => res.json()),
    enabled: !!userId,
  });

  // Fetch available voices
  const { data: voicesData, isLoading: isLoadingVoices } = useQuery({
    queryKey: ['/api/elevenlabs/voices'],
    queryFn: () => apiRequest('GET', '/api/elevenlabs/voices')
      .then(res => res.json()),
    enabled: tab === 'voice'
  });

  // Generate avatar prompt
  const promptMutation = useMutation({
    mutationFn: (data: AvatarFormData) => apiRequest('POST', '/api/avatars/generate-prompt', data)
      .then(res => res.json()),
    onSuccess: (data) => {
      setGeneratedPrompt(data.prompt);
      toast({
        title: 'Prompt generado',
        description: 'Se ha generado un prompt para tu avatar.',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'No se pudo generar el prompt.',
        variant: 'destructive',
      });
    }
  });

  // Generate 3D model from image
  const model3dMutation = useMutation({
    mutationFn: (data: { imageUrl: string }) => apiRequest('POST', '/api/avatars/generate-3d', data)
      .then(res => res.json()),
    onSuccess: (data) => {
      setModel3dUrl(data.model3dUrl);
      toast({
        title: 'Modelo 3D generado',
        description: 'Se ha generado un modelo 3D a partir de tu imagen.',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'No se pudo generar el modelo 3D.',
        variant: 'destructive',
      });
    }
  });

  // Create talking avatar video
  const talkingAvatarMutation = useMutation({
    mutationFn: (data: { imageUrl: string, text: string, voice?: { provider: string, voiceId: string } }) => 
      apiRequest('POST', '/api/did/create-talking-avatar', data)
        .then(res => res.json()),
    onSuccess: (data) => {
      toast({
        title: 'Video generado',
        description: 'Se ha generado un video de tu avatar hablando.',
      });
      // Aquí podrías actualizar la UI para mostrar el video
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'No se pudo generar el video.',
        variant: 'destructive',
      });
    }
  });

  // Initialize face mesh
  useEffect(() => {
    if (tab === 'capture' && !faceMeshInitialized) {
      // Load TensorFlow.js models
      const loadModels = async () => {
        try {
          await tf.ready();
          setFaceMeshInitialized(true);
          toast({
            title: 'Face detection ready',
            description: 'You can now capture your face for avatar creation.',
          });
        } catch (error) {
          console.error('Could not initialize TensorFlow:', error);
          toast({
            title: 'Error',
            description: 'Could not initialize face detection.',
            variant: 'destructive',
          });
        }
      };
      
      loadModels();
    }
  }, [tab, faceMeshInitialized, toast]);

  // Handle text generation
  const handleGeneratePrompt = () => {
    if (!userId) {
      toast({ variant: 'destructive', title: 'Sign in required', description: 'Please sign in to generate avatars.' });
      return;
    }
    promptMutation.mutate({
      ...avatarForm,
      userId,
    });
  };

  // Handle image capture
  const captureImage = () => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      setImageUrl(imageSrc);
      toast({
        title: 'Imagen capturada',
        description: 'Imagen capturada correctamente.',
      });
    }
  };

  // Handle 3D model generation
  const generate3DModel = () => {
    if (imageUrl) {
      model3dMutation.mutate({ imageUrl });
    } else {
      toast({
        title: 'Error',
        description: 'Necesitas capturar una imagen primero.',
        variant: 'destructive',
      });
    }
  };

  // Handle avatar talking
  const generateTalkingAvatar = () => {
    if (imageUrl && talkText) {
      const payload: any = {
        imageUrl,
        text: talkText
      };
      
      if (selectedVoice) {
        payload.voice = {
          provider: 'elevenlabs',
          voiceId: selectedVoice
        };
      }
      
      talkingAvatarMutation.mutate(payload);
    } else {
      toast({
        title: 'Error',
        description: 'Necesitas una imagen y un texto para que el avatar hable.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="container mx-auto p-4 avatar-studio-accent">
      <div className="mb-8 text-center">
        <h1 className="hero-text">
          Avatar <span className="ai-highlight">Studio</span>
        </h1>
        <p className="hero-subtext">
          Crea, personaliza y anima avatares virtuales con tecnología de inteligencia artificial
        </p>
      </div>
      
      <Tabs value={tab} onValueChange={setTab} className="mb-8">
        <TabsList className="grid grid-cols-4 mb-4">
          <TabsTrigger value="create">Crear Avatar</TabsTrigger>
          <TabsTrigger value="capture">Capturar</TabsTrigger>
          <TabsTrigger value="model">Modelo 3D</TabsTrigger>
          <TabsTrigger value="voice">Voz y Animación</TabsTrigger>
        </TabsList>
        
        {/* Create Avatar Tab */}
        <TabsContent value="create">
          <Card>
            <CardHeader>
              <CardTitle>Crear Nuevo Avatar</CardTitle>
              <CardDescription>
                Define las características de tu avatar para generar un prompt descriptivo.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  value={avatarForm.name}
                  onChange={(e) => setAvatarForm({ ...avatarForm, name: e.target.value })}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="style">Estilo</Label>
                <Select 
                  value={avatarForm.style}
                  onValueChange={(value) => setAvatarForm({ ...avatarForm, style: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un estilo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="realistic">Realista</SelectItem>
                    <SelectItem value="cartoon">Caricatura</SelectItem>
                    <SelectItem value="anime">Anime</SelectItem>
                    <SelectItem value="3d">3D</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="gender">Género</Label>
                <Select 
                  value={avatarForm.gender}
                  onValueChange={(value: 'male' | 'female' | 'neutral') => 
                    setAvatarForm({ ...avatarForm, gender: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un género" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Masculino</SelectItem>
                    <SelectItem value="female">Femenino</SelectItem>
                    <SelectItem value="neutral">Neutral</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="age">Edad: {avatarForm.age}</Label>
                <Slider
                  id="age"
                  min={18}
                  max={80}
                  step={1}
                  value={[avatarForm.age]}
                  onValueChange={(value) => setAvatarForm({ ...avatarForm, age: value[0] })}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="expression">Expresión</Label>
                <Select 
                  value={avatarForm.expression}
                  onValueChange={(value) => setAvatarForm({ ...avatarForm, expression: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una expresión" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="neutral">Neutral</SelectItem>
                    <SelectItem value="happy">Feliz</SelectItem>
                    <SelectItem value="serious">Serio</SelectItem>
                    <SelectItem value="friendly">Amigable</SelectItem>
                    <SelectItem value="professional">Profesional</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Descripción Adicional</Label>
                <Textarea
                  id="description"
                  value={avatarForm.description}
                  onChange={(e) => setAvatarForm({ ...avatarForm, description: e.target.value })}
                  placeholder="Escribe detalles adicionales para tu avatar..."
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                onClick={handleGeneratePrompt}
                disabled={promptMutation.isPending || !avatarForm.name}
                className="glow-button"
              >
                {promptMutation.isPending ? 'Generando...' : 'Generar Prompt'}
              </Button>
            </CardFooter>
          </Card>
          
          {generatedPrompt && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Prompt Generado</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">{generatedPrompt}</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        {/* Capture Tab */}
        <TabsContent value="capture">
          <Card>
            <CardHeader>
              <CardTitle>Capturar Imagen</CardTitle>
              <CardDescription>
                Usa tu cámara para capturar una imagen para tu avatar.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative">
                  <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/png"
                    videoConstraints={{ width: 480, height: 480, facingMode: "user" }}
                    className="rounded-lg border border-gray-300 w-full"
                  />
                  <canvas 
                    ref={canvasRef} 
                    className="absolute top-0 left-0 w-full h-full pointer-events-none"
                  />
                </div>
                
                {imageUrl && (
                  <div>
                    <h3 className="text-lg font-medium mb-2">Imagen Capturada</h3>
                    <img
                      src={imageUrl}
                      alt="Captured"
                      className="rounded-lg border border-gray-300 w-full"
                    />
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button 
                onClick={captureImage}
                className="glow-button"
              >
                Capturar Imagen
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setImageUrl(null)}
                disabled={!imageUrl}
              >
                Descartar
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
        
        {/* 3D Model Tab */}
        <TabsContent value="model">
          <Card>
            <CardHeader>
              <CardTitle>Modelo 3D</CardTitle>
              <CardDescription>
                Genera un modelo 3D a partir de tu imagen capturada.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-lg font-medium mb-2">Imagen Base</h3>
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt="Source"
                      className="rounded-lg border border-gray-300 w-full"
                    />
                  ) : (
                    <div className="bg-gray-100 rounded-lg border border-gray-300 w-full h-[300px] flex items-center justify-center">
                      <p className="text-gray-500">No hay imagen capturada</p>
                    </div>
                  )}
                </div>
                
                <div className="h-[300px]">
                  <h3 className="text-lg font-medium mb-2">Modelo 3D</h3>
                  {model3dUrl ? (
                    <div className="bg-gray-100 rounded-lg border border-gray-300 w-full h-full">
                      <React.Suspense fallback={<div>Cargando modelo...</div>}>
                        <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 0, 4], fov: 50 }}>
                          <ambientLight intensity={0.5} />
                          <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} />
                          <pointLight position={[-10, -10, -10]} />
                          <Model url={model3dUrl} />
                          <OrbitControls />
                        </Canvas>
                      </React.Suspense>
                    </div>
                  ) : (
                    <div className="bg-gray-100 rounded-lg border border-gray-300 w-full h-full flex items-center justify-center">
                      <p className="text-gray-500">No hay modelo 3D generado</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                onClick={generate3DModel}
                disabled={model3dMutation.isPending || !imageUrl}
                className="glow-button"
              >
                {model3dMutation.isPending ? 'Generando...' : 'Generar Modelo 3D'}
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
        
        {/* Voice & Animation Tab */}
        <TabsContent value="voice">
          <Card>
            <CardHeader>
              <CardTitle>Voz y Animación</CardTitle>
              <CardDescription>
                Da vida a tu avatar con voz y animación.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="voice">Selecciona una Voz</Label>
                <Select 
                  value={selectedVoice}
                  onValueChange={setSelectedVoice}
                  disabled={isLoadingVoices}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una voz" />
                  </SelectTrigger>
                  <SelectContent>
                    {voicesData?.voices?.map((voice: any) => (
                      <SelectItem key={voice.voice_id} value={voice.voice_id}>
                        {voice.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="text">Texto para que el Avatar Hable</Label>
                <Textarea
                  id="text"
                  value={talkText}
                  onChange={(e) => setTalkText(e.target.value)}
                  placeholder="Escribe el texto que quieres que diga tu avatar..."
                  rows={4}
                />
              </div>
              
              <div className="mt-4">
                <Button 
                  onClick={generateTalkingAvatar}
                  disabled={talkingAvatarMutation.isPending || !imageUrl || !talkText}
                  className="glow-button"
                >
                  {talkingAvatarMutation.isPending ? 'Generando...' : 'Generar Avatar Parlante'}
                </Button>
              </div>
              
              {/* Here you would display the generated video */}
              {talkingAvatarMutation.data?.url && (
                <div className="mt-4">
                  <h3 className="text-lg font-medium mb-2">Video Generado</h3>
                  <video 
                    src={talkingAvatarMutation.data.url} 
                    controls
                    className="w-full rounded-lg border border-gray-300"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}